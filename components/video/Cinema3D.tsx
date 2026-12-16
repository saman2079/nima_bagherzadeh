"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Maximize2, Pause, Play, Scan, SkipForward, Speaker, Volume2, VolumeX, RotateCcw, BookOpen, Rewind, FastForward, Sparkles, Crosshair, Lightbulb, Info } from "lucide-react";
import type { Video } from "@/lib/types";

// 3D cinema hall (three.js, loaded lazily). A small room with 3 rows x 5 seats. The screen shows the video
// (file provider) or an animated demo picture (mock provider). Every few frames the picture is down-sampled to
// a few pixels and its average colour drives two point lights next to the screen, so the room, seats and
// people are lit by the film. Occupied seats get a small cute figure (procedural, or /models/person.glb).
// The viewer sits in seat VIEWER_SEAT (camera). Optional /models/hall.glb replaces the room.

export type Occupant = { seat: number; color: string };

const COLS = 5;
const ROWS = 3;
const labelHeight = (l: string) => (/4k/i.test(l) ? 2160 : /2k/i.test(l) ? 1440 : parseInt(l) || 0);

// "Auto": the biggest rendition that fits the screen and the connection (original file if there are no renditions).
function autoPick(video: { embedUrl: string | null; qualities?: { label: string; url: string }[] }): string {
  const list = (video.qualities ?? []).slice().sort((a, b) => labelHeight(a.label) - labelHeight(b.label));
  if (list.length === 0) return video.embedUrl!;
  const nav = navigator as Navigator & { connection?: { downlink?: number; saveData?: boolean } };
  const slow = nav.connection?.saveData || (nav.connection?.downlink ?? 10) < 2.5;
  const px = Math.max(window.innerWidth, window.innerHeight) * (window.devicePixelRatio || 1);
  const target = slow ? 480 : px >= 2400 ? 1080 : 720;
  const fit = list.filter((q) => labelHeight(q.label) <= target);
  return (fit.length ? fit[fit.length - 1] : list[0]).url;
}

export const VIEWER_SEAT = 12; // back row, middle
export const SEAT_COUNT = COLS * ROWS;

function seatPos(i: number) {
  const r = Math.floor(i / COLS);
  const c = (i % COLS) - 2;
  return { x: c * 1.15, y: r * 0.4, z: 1.2 + r * 1.7 };
}

export function Cinema3D({ video, occupants }: { video: Video; occupants: Occupant[] }) {
  const mountRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const videoElRef = useRef<HTMLVideoElement | null>(null);
  const occRef = useRef<Occupant[]>(occupants);
  // imperative controls read every frame by the scene
  const ctl = useRef({ focus: false, skip: false, lights: 0, wet: 1, fx: true, recenter: false, manual: null as number | null, replay: () => {}, setSrc: (_url: string) => {} });
  const [focus, setFocus] = useState(false);
  const [fx, setFx] = useState(true);
  const [offCenter, setOffCenter] = useState(false);
  const [quality, setQuality] = useState(0);
  const [qOpen, setQOpen] = useState(false);
  const [qSel, setQSel] = useState<string>("auto");
  const [introDone, setIntroDone] = useState(false);
  const [cineSound, setCineSound] = useState(true);
  const [ended, setEnded] = useState(false);
  const [article, setArticle] = useState<{ slug: string; title: string; paragraphs: string[] } | null>(null);
  const syncRef = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const [loadPct, setLoadPct] = useState<number | null>(null);
  const [time, setTime] = useState({ cur: 0, dur: 0 });
  const [speed, setSpeed] = useState(1);
  const [vol, setVol] = useState(1);
  const [ui, setUi] = useState(true);
  const [flash, setFlash] = useState<{ side: "l" | "r"; id: number } | null>(null);
  const uiRef = useRef(true);
  const toggleUiRef = useRef<() => void>(() => {});
  const [infoOpen, setInfoOpen] = useState(false);
  uiRef.current = ui || !playing; // timeupdate re-renders only while controls are visible
  const uiTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFile = video.provider === "file" && !!video.embedUrl;

  useEffect(() => {
    const slug = new URLSearchParams(window.location.search).get("from");
    if (!slug) return;
    fetch(`/api/post-text/${encodeURIComponent(slug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => d && setArticle(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    occRef.current = occupants;
    syncRef.current?.();
  }, [occupants]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
      const { clone: cloneSkinned } = await import("three/examples/jsm/utils/SkeletonUtils.js");
      if (disposed) return;

      const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      const coarse = window.matchMedia("(pointer: coarse)").matches;
      const maxDpr = coarse ? 1.25 : 2;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFShadowMap;
      renderer.shadowMap.autoUpdate = false; // refreshed every few frames in the loop
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x03060b);
      scene.fog = new THREE.Fog(0x03060b, 8, 18);
      try {
        // soft image-based reflections on glossy parts of the hall
        const { RoomEnvironment } = await import("three/examples/jsm/environments/RoomEnvironment.js");
        const pm = new THREE.PMREMGenerator(renderer);
        scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = 0.3;
        pm.dispose();
      } catch { /* optional */ }
      const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 60);
      const baseFov = () => (mount.clientWidth / Math.max(1, mount.clientHeight) < 1 ? 58 : 46);
      const vp = seatPos(VIEWER_SEAT);
      const camHome = new THREE.Vector3(vp.x, vp.y + 1.25, vp.z + 0.1);
      camera.position.set(0, 2.4, 7.0); // intro: walk in from the door
      const look = new THREE.Vector3(0, 2.1, -3);

      // ---- screen picture source
      const SW = 6.4, SH = SW * 9 / 16, SY = 2.55, SZ = -3.0;
      let source: HTMLVideoElement | HTMLCanvasElement;
      let drawDemo: ((t: number) => void) | null = null;
      if (isFile) {
        const v = document.createElement("video");
        v.src = autoPick(video);
        // switching quality keeps the position and the play state
        ctl.current.setSrc = (url: string) => {
          const t = v.currentTime, was = !v.paused && !v.ended;
          v.src = url;
          v.addEventListener("loadedmetadata", () => { v.currentTime = t; if (was) v.play().catch(() => {}); }, { once: true });
        };
        v.crossOrigin = "anonymous";
        v.playsInline = true;
        v.loop = false;
        v.addEventListener("ended", () => { setEnded(true); setPlaying(false); ctl.current.lights = 1; ctl.current.manual = null; });
        v.preload = "auto";
        videoElRef.current = v;
        v.addEventListener("loadedmetadata", () => setQuality(v.videoHeight || 0));
        v.addEventListener("timeupdate", () => { if (!uiRef.current) return; setProgress(v.duration ? v.currentTime / v.duration : 0); setTime({ cur: v.currentTime, dur: v.duration || 0 }); });
        source = v;
      } else {
        const c = document.createElement("canvas");
        c.width = 512; c.height = 288;
        const g = c.getContext("2d")!;
        drawDemo = (t) => {
          const k = t * 0.25;
          const grd = g.createLinearGradient(0, 0, 512, 288);
          grd.addColorStop(0, `hsl(${205 + Math.sin(k) * 25}, 60%, ${28 + Math.sin(k * 1.7) * 10}%)`);
          grd.addColorStop(1, `hsl(${35 + Math.sin(k * 0.7) * 20}, 75%, ${30 + Math.cos(k * 1.3) * 12}%)`);
          g.fillStyle = grd; g.fillRect(0, 0, 512, 288);
          g.fillStyle = "rgba(255,255,255,0.16)";
          g.beginPath(); g.arc(256 + Math.sin(k * 1.4) * 170, 144 + Math.cos(k) * 60, 60, 0, 7); g.fill();
          g.fillStyle = "rgba(0,0,0,0.35)"; g.fillRect(0, 0, 512, 28); g.fillRect(0, 260, 512, 28);
        };
        source = c;
      }
      const tex = isFile ? new THREE.VideoTexture(source as HTMLVideoElement) : new THREE.CanvasTexture(source as HTMLCanvasElement);
      tex.colorSpace = THREE.SRGBColorSpace;

      // ---- materials
      const mat = (color: number, rough = 0.9) => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0.05 });
      const wallMat = mat(0x24405e), floorMat = mat(0x2a1d22, 0.85), seatMat = mat(0x9a2a38, 0.65), frameMat = mat(0x07090d, 0.5);
      const room = new THREE.Group();
      scene.add(room);
      const mk = (g: import("three").BufferGeometry, m: import("three").Material, x = 0, y = 0, z = 0) => {
        const o = new THREE.Mesh(g, m); o.position.set(x, y, z); room.add(o); return o;
      };

      // ---- room (procedural; hall.glb can replace it)
      const W = 10, H = 5.2, D = 11, ZC = 2;
      mk(new THREE.PlaneGeometry(W, D), floorMat, 0, 0, ZC).rotation.x = -Math.PI / 2;
      for (let r = 0; r < ROWS; r++) mk(new THREE.BoxGeometry(W - 0.4, 0.4 * (r + 1), 1.7), floorMat, 0, 0.2 * (r + 1) - 0.0, 1.2 + r * 1.7 - 0.0).position.y = 0.2 * (r + 1);
      const ceil = mk(new THREE.PlaneGeometry(W, D), mat(0x0b121c), 0, H, ZC); ceil.rotation.x = Math.PI / 2;
      mk(new THREE.PlaneGeometry(W, H), wallMat, 0, H / 2, SZ - 0.05);
      const bw = mk(new THREE.PlaneGeometry(W, H), wallMat, 0, H / 2, ZC + D / 2); bw.rotation.y = Math.PI;
      const lw = mk(new THREE.PlaneGeometry(D, H), wallMat, -W / 2, H / 2, ZC); lw.rotation.y = Math.PI / 2;
      const rw = mk(new THREE.PlaneGeometry(D, H), wallMat, W / 2, H / 2, ZC); rw.rotation.y = -Math.PI / 2;
      // side wall acoustic panels
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) mk(new THREE.BoxGeometry(0.1, 2.6, 1.2), mat(0x0f1b2a), s * (W / 2 - 0.05), 2.2, -2 + i * 2.1);
      // screen frame + screen
      mk(new THREE.BoxGeometry(SW + 0.35, SH + 0.35, 0.08), frameMat, 0, SY, SZ - 0.06);
      const screen = mk(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, SY, SZ + 0.03);
      screen.name = "Screen";
      // stage curtains
      for (const s of [-1, 1]) mk(new THREE.BoxGeometry(1.1, 4.6, 0.3), mat(0x3a0f14), s * (SW / 2 + 0.95), 2.4, SZ + 0.1);
      // exit sign
      mk(new THREE.BoxGeometry(0.5, 0.18, 0.05), new THREE.MeshBasicMaterial({ color: 0x35d07f }), -W / 2 + 0.4, 3.4, ZC + D / 2 - 0.1);

      // ---- seats
      let seatPts = Array.from({ length: SEAT_COUNT }, (_, i) => { const q = seatPos(i); return { x: q.x, y: q.y + 0.4, z: q.z }; });
      const seats: import("three").Object3D[] = [];
      for (let i = 0; i < SEAT_COUNT; i++) {
        const p = seatPos(i);
        const g = new THREE.Group();
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.8), seatMat); base.position.y = 0.42;
        const back = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.18), seatMat); back.position.set(0, 0.75, 0.36);
        const armL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.6), frameMat); armL.position.set(-0.42, 0.62, 0.05);
        const armR = armL.clone(); armR.position.x = 0.42;
        g.add(base, back, armL, armR);
        g.position.set(p.x, p.y + 0.4, p.z);
        room.add(g); seats.push(g);
      }

      // ---- lights driven by the picture
      scene.add(new THREE.AmbientLight(0x9fb4d0, 0.9));
      scene.add(new THREE.HemisphereLight(0x8fb0d8, 0x2a1d22, 0.8));
      const glow = new THREE.MeshBasicMaterial({ color: 0xffc98a });
      for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) {
        mk(new THREE.BoxGeometry(0.06, 0.35, 0.2), glow, sx * (W / 2 - 0.08), 2.6, -1.8 + i * 2.6);
        const pl = new THREE.PointLight(0xffb36b, 3.5, 5, 1.8); pl.position.set(sx * (W / 2 - 0.5), 2.6, -1.8 + i * 2.6); room.add(pl);
      }
      const stairGlow = new THREE.MeshBasicMaterial({ color: 0x5fb0ff });
      for (let r = 0; r < ROWS; r++) mk(new THREE.BoxGeometry(W - 0.4, 0.03, 0.04), stairGlow, 0, 0.4 * (r + 1) + 0.02, 1.2 + r * 1.7 - 0.84);
      const lightL = new THREE.PointLight(0xffffff, 20, 16, 1.6); lightL.position.set(-2.6, 2.6, -2.4);
      const lightR = new THREE.PointLight(0xffffff, 20, 16, 1.6); lightR.position.set(2.6, 2.6, -2.4);
      const lightMid = new THREE.PointLight(0xffffff, 10, 14, 1.8); lightMid.position.set(0, 3.8, 0.5);
      room.add(lightL, lightR, lightMid);

      // projector beam + dust
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(2.6, 9.6, 32, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x9ab6d6, transparent: true, opacity: 0.05, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      );
      beam.position.set(0, 4.2, 2.3);
      beam.rotation.x = -Math.PI / 2 + 0.02;
      beam.scale.set(1, 1, 0.7);
      scene.add(beam);
      const DUST = 220;
      let dustMinY = 0, dustMaxY = 4.5;
      const dustGeo = new THREE.BufferGeometry();
      const dp = new Float32Array(DUST * 3);
      for (let i = 0; i < DUST; i++) { dp[i * 3] = (Math.random() - 0.5) * 5; dp[i * 3 + 1] = Math.random() * 4.5; dp[i * 3 + 2] = -2.5 + Math.random() * 9; }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
      const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xdfe8f5, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
      dust.visible = false; // the white specks looked bad; kept only as a hook

      // ---- people
      const loader = new GLTFLoader();
      const tryLoad = (url: string, onProgress?: (pct: number) => void) =>
        fetch(url, { method: "HEAD" })
          .then((r) => (r.ok ? loader.loadAsync(url, (e) => e.total && onProgress?.(Math.round((e.loaded / e.total) * 100))) : null))
          .catch(() => null);
      const personModel = await tryLoad("/models/person.glb");
      if (disposed) { renderer.dispose(); return; }
      const hallModel = await tryLoad("/models/hall.glb", (pct) => setLoadPct(pct));
      setLoadPct(null);
      if (disposed) { renderer.dispose(); return; }
      // Layout of /models/hall.glb (cinema interior, mm units, node scale 0.001). Shifted so the screen centre is at x=0.
      let hallMode = false;
      let viewerSeat = VIEWER_SEAT;
      let faceY = 0; // figures face -z in the procedural hall, +z in the GLB hall
      let path: import("three").CatmullRomCurve3 | null = null;
      let houseBase = 0;
      const lamps: import("three").Mesh[] = [];
      const lampMats: { m: import("three").MeshStandardMaterial; base: import("three").Color }[] = [];
      let glowMat: import("three").MeshBasicMaterial | null = null;
      let spot: import("three").SpotLight | null = null;
      const houseLights: import("three").Light[] = [];
      const ambient = scene.children.find((c) => (c as unknown as { isAmbientLight?: boolean }).isAmbientLight) as import("three").AmbientLight | undefined;
      const hemi = scene.children.find((c) => (c as unknown as { isHemisphereLight?: boolean }).isHemisphereLight) as import("three").HemisphereLight | undefined;
      if (hallModel) {
        hallMode = true;
        room.visible = false;
        // volumetric-looking projector beam: bright at the booth, fading towards the screen and at its edges
        beam.geometry.dispose();
        beam.geometry = new THREE.ConeGeometry(2.15, 8.1, 40, 1, true);
        (beam as unknown as { material: import("three").Material }).material = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
          uniforms: { uColor: { value: new THREE.Color(0x9ab6d6) }, uOpacity: { value: 0 } },
          vertexShader: "varying float vT; varying vec3 vN; varying vec3 vV; void main(){ vT = position.y / 8.1 + 0.5; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
          fragmentShader: "uniform vec3 uColor; uniform float uOpacity; varying float vT; varying vec3 vN; varying vec3 vV; void main(){ float edge = pow(abs(dot(normalize(vN), normalize(vV))), 1.6); gl_FragColor = vec4(uColor, uOpacity * (0.2 + 0.8 * vT) * edge); }",
        });
        beam.position.set(0, 2.45, 0);
        beam.rotation.set(-Math.PI / 2, 0, 0);
        beam.scale.set(1, 1, 0.55);
        const OX = 69.472, OZ = 26.5;
        hallModel.scene.position.set(OX, 0, OZ);
        scene.add(hallModel.scene);
        hallModel.scene.traverse((o) => {
          const mesh = o as import("three").Mesh;
          if (!mesh.isMesh) return;
          const ms = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as import("three").MeshStandardMaterial[];
          for (const mm of ms) {
            if (mm.color && !(mm as { _lifted?: boolean })._lifted) {
              mm.color.multiplyScalar(2.6);
              mm.roughness = Math.max(mm.roughness ?? 0.7, 0.6);
              mm.metalness = Math.min(mm.metalness ?? 0, 0.15);
              (mm as { _lifted?: boolean })._lifted = true;
            }
          }
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          // ceiling lamps: own emissive material so they really switch off and on
          let anc: import("three").Object3D | null = mesh; let isLamp = false;
          while (anc) { if (/light|lamp/i.test(anc.name)) { isLamp = true; break; } anc = anc.parent; }
          if (isLamp && !Array.isArray(mesh.material)) {
            const lm = (mesh.material as import("three").MeshStandardMaterial).clone();
            lm.emissive = new THREE.Color(0xffe0b0); lm.emissiveIntensity = 2;
            mesh.material = lm; mesh.castShadow = false;
            lamps.push(mesh); lampMats.push({ m: lm, base: lm.color.clone() });
          }
          for (const mm of ms) { if (mm.envMapIntensity !== undefined) mm.envMapIntensity = 0.8; }
          if (/^wall_screen/.test(mesh.parent?.name ?? "")) mesh.visible = false; // we draw our own picture plane
        });

        // picture plane in front of the screen box (16:9 contained in 4.07 x 1.85 m)
        const sw = 4.07, sh = sw * 9 / 16;
        const pic = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
        pic.position.set(0, 1.85, -22.463 + OZ - 0.004);
        pic.rotation.y = Math.PI; // faces -z, towards the seats
        scene.add(pic);
        look.set(0, 1.85, -22.463 + OZ);
        // soft glow around the picture (cheap bloom) that follows the film colour
        const gc = document.createElement("canvas"); gc.width = gc.height = 128;
        const gx = gc.getContext("2d")!;
        const gg = gx.createRadialGradient(64, 64, 0, 64, 64, 64);
        gg.addColorStop(0, "rgba(255,255,255,0.9)"); gg.addColorStop(0.45, "rgba(255,255,255,0.25)"); gg.addColorStop(1, "rgba(255,255,255,0)");
        gx.fillStyle = gg; gx.fillRect(0, 0, 128, 128);
        glowMat = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0x7596b5, opacity: 0.5, toneMapped: false });
        const glow = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.2), glowMat);
        glow.position.set(0, 1.85, -22.463 + OZ - 0.0035); glow.rotation.y = Math.PI; scene.add(glow);
        // the screen as a light source that casts real shadows (seat backs, heads) towards the back of the hall
        spot = new THREE.SpotLight(0xffffff, 90, 14, 0.95, 0.9, 1.4);
        spot.position.set(0, 1.9, -22.463 + OZ - 0.2);
        spot.target.position.set(0, 0.2, -2.5);
        spot.castShadow = true;
        spot.shadow.mapSize.set(512, 512);
        spot.shadow.bias = -0.0005; spot.shadow.normalBias = 0.03;
        spot.shadow.camera.near = 0.5; spot.shadow.camera.far = 14;
        scene.add(spot, spot.target);

        // seats: 6 rows (back to front) x 7 columns
        const cols = [-71826, -71358, -70917, -70476, -70035, -69594, -69153].map((v) => v / 1000 + OX);
        const rowsZ = [-30206, -29356, -28506, -27656, -26806, -25956].map((v) => v / 1000 + OZ);
        const rowsY = [1.152, 0.852, 0.552, 0.252, -0.048, -0.348];
        seatPts = [];
        for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) seatPts.push({ x: cols[c], y: rowsY[r], z: rowsZ[r] });
        viewerSeat = 2 * 7 + 5;
        faceY = Math.PI;
        dustMinY = 0.6; dustMaxY = 3.4;
        const dpa = dustGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < DUST; i++) { dpa[i * 3] = -2.4 + Math.random() * 5; dpa[i * 3 + 1] = dustMinY + Math.random() * (dustMaxY - dustMinY); dpa[i * 3 + 2] = -4.5 + Math.random() * 8.5; }

        // lights: fill + house lights that dim when the film starts
        if (ambient) ambient.intensity = 1.5;
        if (hemi) hemi.intensity = 1.2;
        houseBase = 1;
        for (const z of [-3.2, -0.6, 2.0]) {
          const l = new THREE.PointLight(0xffd9a8, 14, 9, 1.5); l.position.set(0, 3.1, z); scene.add(l); houseLights.push(l);
        }
        lightL.position.set(-1.35, 1.8, -22.463 + OZ - 0.6); lightR.position.set(1.35, 1.8, -22.463 + OZ - 0.6); lightMid.position.set(0, 2.6, 0.5);
        scene.fog = new THREE.Fog(0x03060b, 9, 22);

        // camera path: in through the door, down the right aisle, along the gap between rows, sit in row 3, seat 4
        const fy = (z: number) => 1.152 - 0.3529 * (z + 3.706);
        const vz = rowsZ[2], vx = cols[5];
        const pts = [
          [1.1, 1.45, -3.5], [1.1, 1.45, -2.9], [1.1, 1.42, vz - 0.42], [0.55, 1.3, vz - 0.42], [vx + 0.4, 1.12, vz - 0.4], [vx, 0.98, vz - 0.12],
        ].map(([x, h, z]) => new THREE.Vector3(x, fy(z) + h, z));
        path = new THREE.CatmullRomCurve3(pts, false, "centripetal");
        camHome.copy(pts[pts.length - 1]);
      }

      const skin = [0xf1c9a5, 0xd9a07a, 0xb97c58, 0x8d5a3b];
      const makePerson = (color: string, seat: number) => {
        if (personModel) return cloneSkinned(personModel.scene);
        const g = new THREE.Group();
        const col = new THREE.Color(color);
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.2, 0.36, 6, 14), new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 }));
        body.position.y = 0.6;
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), new THREE.MeshStandardMaterial({ color: skin[seat % skin.length], roughness: 0.6 }));
        head.position.y = 1.05;
        const hair = new THREE.Mesh(new THREE.SphereGeometry(0.215, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.9 }));
        hair.position.y = 1.07; hair.rotation.x = -0.25; // covers the back of the head (we look at their backs)
        const earL = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), head.material); earL.position.set(-0.2, 1.05, 0);
        const earR = earL.clone(); earR.position.x = 0.2;
        g.add(body, head, hair, earL, earR);
        g.userData.head = head; g.userData.hair = hair;
        return g;
      };
      const figures = new Map<number, import("three").Object3D>();
      const sync = () => {
        const want = new Map(occRef.current.filter((o) => o.seat !== viewerSeat && o.seat >= 0 && o.seat < seatPts.length).map((o) => [o.seat, o]));
        for (const [s, f] of figures) if (!want.has(s)) { scene.remove(f); figures.delete(s); }
        for (const [s, o] of want) {
          if (figures.has(s)) continue;
          const f = makePerson(o.color, s);
          const p = seatPts[s];
          f.position.set(p.x, p.y + 0.15, p.z - 0.05);
          f.scale.setScalar(0.01);
          f.userData.born = performance.now();
          scene.add(f); figures.set(s, f);
        }
      };
      syncRef.current = sync;
      sync();

      // ---- sampling the picture for light reflection
      const sc = document.createElement("canvas"); sc.width = 16; sc.height = 9;
      const sg = sc.getContext("2d", { willReadFrequently: true })!;
      const avg = { l: new THREE.Color(0x335577), r: new THREE.Color(0x335577) };
      let lastSample = 0, sampleOk = true;
      const sample = () => {
        try {
          sg.drawImage(source, 0, 0, 16, 9);
          const d = sg.getImageData(0, 0, 16, 9).data;
          const sums = [[0, 0, 0, 0], [0, 0, 0, 0]];
          for (let y = 0; y < 9; y++) for (let x = 0; x < 16; x++) {
            const k = (y * 16 + x) * 4, h = x < 8 ? 0 : 1;
            sums[h][0] += d[k]; sums[h][1] += d[k + 1]; sums[h][2] += d[k + 2]; sums[h][3]++;
          }
          const set = (c: import("three").Color, s: number[]) => c.setRGB(s[0] / s[3] / 255, s[1] / s[3] / 255, s[2] / s[3] / 255, THREE.SRGBColorSpace);
          set(avg.l, sums[0]); set(avg.r, sums[1]);
        } catch { sampleOk = false; } // tainted canvas (no CORS): keep a neutral blue glow
      };

      // ---- sizing, look-around
      const resize = () => {
        const w = mount.clientWidth, h = mount.clientHeight;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.fov = baseFov();
        camera.updateProjectionMatrix();
      };
      resize();
      window.addEventListener("resize", resize);
      const m = { x: 0, y: 0, tx: 0, ty: 0 };
      // drag to look around (finger or mouse): left/right and up/down, stays where you leave it
      const lk = { yaw: 0, pitch: 0, ty: 0, tp: 0 };
      let drag: { x: number; y: number; yaw: number; pitch: number } | null = null;
      let offFlag = false;
      mount.style.touchAction = "none";
      const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
      const onDown = (e: PointerEvent) => { drag = { x: e.clientX, y: e.clientY, yaw: lk.ty, pitch: lk.tp }; mount.setPointerCapture?.(e.pointerId); };
      const onDrag = (e: PointerEvent) => {
        if (!drag) return;
        lk.ty = clamp(drag.yaw + (e.clientX - drag.x) * 0.005, -1.3, 1.3);
        lk.tp = clamp(drag.pitch + (e.clientY - drag.y) * 0.004, -0.6, 0.6);
        const off = Math.abs(lk.ty) + Math.abs(lk.tp) > 0.1;
        if (off !== offFlag) { offFlag = off; setOffCenter(off); }
      };
      const ray = new THREE.Raycaster();
      let lastTap = { t: 0, x: 0 };
      let tapTimer: ReturnType<typeof setTimeout> | null = null;
      const onUp = (e: PointerEvent) => {
        const d = drag; drag = null;
        if (d && e.type === "pointerup" && Math.hypot(e.clientX - d.x, e.clientY - d.y) <= 8) {
          const nowT = performance.now();
          if (nowT - lastTap.t < 320 && Math.abs(e.clientX - lastTap.x) < 80) {
            lastTap = { t: 0, x: 0 };
            if (tapTimer) { clearTimeout(tapTimer); tapTimer = null; }
            const v = videoElRef.current; const rr = mount.getBoundingClientRect();
            if (v) {
              const right = e.clientX - rr.left > rr.width / 2;
              v.currentTime = Math.max(0, Math.min((v.duration || 1e9), v.currentTime + (right ? 10 : -10)));
              setFlash({ side: right ? "r" : "l", id: nowT });
              setTimeout(() => setFlash(null), 650);
            }
            return;
          }
          lastTap = { t: nowT, x: e.clientX };
        }
        if (!d || e.type !== "pointerup" || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
        const scheduleToggle = () => { if (tapTimer) clearTimeout(tapTimer); tapTimer = setTimeout(() => toggleUiRef.current(), 340); };
        if (!lamps.length) { scheduleToggle(); return; }
        const r = mount.getBoundingClientRect();
        ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
        if (ray.intersectObjects(lamps, false).length) ctl.current.manual = (ctl.current.manual ?? ctl.current.lights) > 0.5 ? 0 : 1;
        else scheduleToggle();
      };
      mount.addEventListener("pointerdown", onDown);
      mount.addEventListener("pointermove", onDrag);
      mount.addEventListener("pointerup", onUp);
      mount.addEventListener("pointercancel", onUp);

      // cinema sound: low shelf, softened highs, generated room impulse (reverb), compressor
      let directPanRef: StereoPannerNode | null = null;
      let audio: { ac: AudioContext; wet: GainNode; dry: GainNode; low: BiquadFilterNode; mid: BiquadFilterNode; high: BiquadFilterNode } | null = null;
      const initAudio = (v: HTMLVideoElement) => {
        if (audio) return;
        try {
          const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          const ac = new AC();
          const src = ac.createMediaElementSource(v);
          const low = ac.createBiquadFilter(); low.type = "lowshelf"; low.frequency.value = 110; low.gain.value = 8;
          const mid = ac.createBiquadFilter(); mid.type = "peaking"; mid.frequency.value = 3200; mid.Q.value = 0.8; mid.gain.value = 2.5;
          const high = ac.createBiquadFilter(); high.type = "highshelf"; high.frequency.value = 8500; high.gain.value = -3;
          const comp = ac.createDynamicsCompressor();
          comp.threshold.value = -20; comp.ratio.value = 2.6; comp.attack.value = 0.01; comp.release.value = 0.2;
          const dry = ac.createGain(); dry.gain.value = 0.8;
          const wet = ac.createGain(); wet.gain.value = 0.34;
          const conv = ac.createConvolver();
          // a 2.2 s hall tail: decorrelated stereo noise that darkens as it decays, with a short build-up
          const len = Math.floor(ac.sampleRate * 2.2);
          const ir = ac.createBuffer(2, len, ac.sampleRate);
          for (let ch = 0; ch < 2; ch++) {
            const d = ir.getChannelData(ch);
            let lp = 0;
            for (let i = 0; i < len; i++) {
              const x = i / len;
              lp += ((Math.random() * 2 - 1) - lp) * (0.7 - 0.55 * x);
              const attack = Math.min(1, i / (ac.sampleRate * 0.03));
              d[i] = lp * Math.pow(1 - x, 2.6) * attack;
            }
          }
          conv.buffer = ir;
          src.connect(low); low.connect(mid); mid.connect(high);
          // 3D sound: left/right channels come from speakers behind the screen, the side
          // (ambience) signal from rear speakers; the listener follows the camera every frame
          const mkPan = (x: number, y: number, z: number) => {
            const pn = ac.createPanner();
            pn.panningModel = "HRTF"; pn.distanceModel = "inverse";
            pn.refDistance = 1.6; pn.rolloffFactor = 0.9; pn.maxDistance = 30;
            pn.positionX.value = x; pn.positionY.value = y; pn.positionZ.value = z;
            return pn;
          };
          const pre = ac.createGain(); pre.channelCount = 2; pre.channelCountMode = "explicit"; pre.channelInterpretation = "speakers";
          const split = ac.createChannelSplitter(2);
          high.connect(pre); pre.connect(split);
          const spkL = mkPan(-4.2, 1.85, 3.9), spkR = mkPan(4.2, 1.85, 3.9);
          split.connect(spkL, 0); split.connect(spkR, 1);
          const hrtfMix = ac.createGain(); hrtfMix.gain.value = 0.4;
          spkL.connect(hrtfMix); spkR.connect(hrtfMix); hrtfMix.connect(dry);
          // clear direct stereo (headphone separation), panned against head turns
          const directPan = ac.createStereoPanner();
          const directGain = ac.createGain(); directGain.gain.value = 0.85;
          pre.connect(directPan); directPan.connect(directGain); directGain.connect(dry);
          directPanRef = directPan;
          const side = ac.createGain(); const inv = ac.createGain(); inv.gain.value = -1;
          split.connect(side, 0); split.connect(inv, 1); inv.connect(side);
          const sideLp = ac.createBiquadFilter(); sideLp.type = "lowpass"; sideLp.frequency.value = 6000;
          const sideDelay = ac.createDelay(0.1); sideDelay.delayTime.value = 0.022;
          const sideGain = ac.createGain(); sideGain.gain.value = 1.8;
          side.connect(sideLp); sideLp.connect(sideDelay); sideDelay.connect(sideGain);
          const rearL = mkPan(-3.6, 2.2, -3.9), rearR = mkPan(3.6, 2.2, -3.9);
          const rearInv = ac.createGain(); rearInv.gain.value = -1;
          sideGain.connect(rearL); sideGain.connect(rearInv); rearInv.connect(rearR);
          rearL.connect(dry); rearR.connect(dry);
          // low end stays non-directional, felt in the chest like a subwoofer
          const sub = ac.createBiquadFilter(); sub.type = "lowpass"; sub.frequency.value = 130;
          const subGain = ac.createGain(); subGain.gain.value = 0.9;
          pre.connect(sub); sub.connect(subGain); subGain.connect(comp);
          dry.connect(comp);
          // reverb send: 28 ms pre-delay keeps speech clear, band-limited so the tail is neither boomy nor hissy
          const preDelay = ac.createDelay(0.1); preDelay.delayTime.value = 0.028;
          const wetHp = ac.createBiquadFilter(); wetHp.type = "highpass"; wetHp.frequency.value = 220;
          const wetLp = ac.createBiquadFilter(); wetLp.type = "lowpass"; wetLp.frequency.value = 6500;
          high.connect(preDelay); preDelay.connect(wetHp); wetHp.connect(conv); conv.connect(wetLp); wetLp.connect(wet); wet.connect(comp);
          comp.connect(ac.destination);
          audio = { ac, wet, dry, low, mid, high };
          ac.resume().catch(() => {});
        } catch { /* no CORS / unsupported: plain sound */ }
      };
      const play = () => {
        const v = videoElRef.current;
        if (!v) return;
        initAudio(v);
        v.play().then(() => setPlaying(true)).catch(() => { v.muted = true; setMuted(true); v.play().catch(() => setPlaying(false)); });
      };
      ctl.current.replay = () => {
        const v = videoElRef.current;
        ctl.current.lights = 0;
        ctl.current.manual = null;
        setEnded(false);
        if (v) { v.currentTime = 0; play(); }
      };

      const t0 = performance.now();
      let started = false;
      let houseLevel = 1;
      let fxApplied = true;
      let dprScale = 1;
      let frames = 0, fpsAcc = 0, lastFrame = performance.now();
      let t0Shift = 0;
      let introFlag = false;
      let camBlend = 0;
      let raf = 0;
      const ease = (x: number) => 1 - Math.pow(1 - x, 3);
      const frame = () => {
        raf = requestAnimationFrame(frame);
        const now = performance.now(), t = (now - t0) / 1000;

        // intro walk to the seat (4s), then gentle look-around
        if (ctl.current.recenter) { ctl.current.recenter = false; lk.ty = 0; lk.tp = 0; if (offFlag) { offFlag = false; setOffCenter(false); } }
        lk.yaw += (lk.ty - lk.yaw) * 0.18; lk.pitch += (lk.tp - lk.pitch) * 0.18;
        if (path) {
          const INTRO = 8;
          const c = ctl.current;
          if (c.skip && t < INTRO) { c.skip = false; t0Shift = INTRO - t; }
          const tt = t + t0Shift;
          const u = Math.min(1, tt / INTRO);
          if (u >= 1 && !introFlag) { introFlag = true; setIntroDone(true); }
          const e = u * u * (3 - 2 * u); // ease in-out
          path.getPoint(e, camera.position);
          const aim = look.clone(); // always facing the screen: no yaw swings while walking
          const free = Math.min(1, Math.max(0, (u - 0.85) / 0.15));

          // "only the video": glide to the screen so the picture fills the view
          camBlend += ((c.focus && u >= 1 ? 1 : 0) - camBlend) * 0.05;
          if (camBlend > 0.001) {
            const vf = (camera.fov * Math.PI) / 360;
            const hf = Math.atan(Math.tan(vf) * camera.aspect);
            const d = Math.max((4.07 / 2) / Math.tan(hf), (4.07 * 9 / 16 / 2) / Math.tan(vf));
            camera.position.lerp(new THREE.Vector3(0, 1.85, look.z - d), camBlend);
          }
          camera.lookAt(aim);
          const lw = free * (1 - camBlend);
          camera.rotateOnWorldAxis(new THREE.Vector3(0, 1, 0), lk.yaw * lw);
          camera.rotateX(lk.pitch * lw);

          // house lights: fade down while we sit, then follow ctl.lights (on when the film ends)
          if (u < 1) houseLevel = 1 - Math.min(1, Math.max(0, (e - 0.7) / 0.3));
          else houseLevel += ((c.manual ?? c.lights) - houseLevel) * 0.06;
          for (const lm of lampMats) { lm.m.emissiveIntensity = 0.02 + 2.4 * houseLevel; lm.m.color.copy(lm.base).multiplyScalar(0.12 + 0.88 * houseLevel); }
          for (const l of houseLights) l.intensity = 14 * houseLevel * houseBase;
          if (ambient) ambient.intensity = 0.08 + 1.4 * houseLevel;
          if (hemi) hemi.intensity = 0.06 + 1.1 * houseLevel;
          if (audio) {
            const L = audio.ac.listener;
            const fw = camera.getWorldDirection(new THREE.Vector3());
            fw.applyAxisAngle(new THREE.Vector3(0, 1, 0), lk.yaw * 0.9); // exaggerate head turn for the ears
            if (L.positionX) {
              L.positionX.value = camera.position.x; L.positionY.value = camera.position.y; L.positionZ.value = camera.position.z;
              L.forwardX.value = fw.x; L.forwardY.value = fw.y; L.forwardZ.value = fw.z;
              L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
            }
            if (directPanRef) directPanRef.pan.value = Math.max(-0.85, Math.min(0.85, lk.yaw * 1.1 * (1 - camBlend)));
            const w = c.wet;
            audio.wet.gain.value = 0.34 * w; audio.dry.gain.value = 1 - 0.2 * w;
            audio.low.gain.value = 8 * w; audio.mid.gain.value = 2.5 * w; audio.high.gain.value = -3 * w;
          }
          if (!started && t + t0Shift > INTRO * 0.5) {
            started = true;
            play();
          }
        } else {
          const k = ease(Math.min(1, t / 4));
          camera.position.lerpVectors(new THREE.Vector3(0, 2.4, 7.0), camHome, k);
          camera.lookAt(look.x, look.y, look.z);
          if (!started && t > 3) {
            started = true;
            play();
          }
        }

        if (drawDemo) { drawDemo(t); tex.needsUpdate = true; }
        if (now - lastSample > 90 && sampleOk) {
          lastSample = now;
          sample();
        }
        const energy = (c: import("three").Color) => 0.25 + (c.r + c.g + c.b) / 3 * 1.6;
        lightL.color.lerp(avg.l, 0.2); lightR.color.lerp(avg.r, 0.2);
        lightMid.color.copy(lightL.color).lerp(lightR.color, 0.5);
        lightL.intensity = 4 + (30 + 90 * (1 - houseLevel)) * energy(avg.l); lightR.intensity = 4 + (30 + 90 * (1 - houseLevel)) * energy(avg.r);
        if (ambient) ambient.color.set(0xffffff).lerp(lightMid.color, 0.85 * (1 - houseLevel));
        lightMid.intensity = 3 + 12 * energy(lightMid.color);
        const bm = beam.material as import("three").Material & { uniforms?: Record<string, { value: unknown }>; color?: import("three").Color };
        const beamCol = lightMid.color.clone().lerp(new THREE.Color(0xbcd0ea), 0.5);
        if (bm.uniforms) { (bm.uniforms.uColor.value as import("three").Color).copy(beamCol); bm.uniforms.uOpacity.value = 0.1 * (1 - houseLevel); }
        else bm.color?.copy(beamCol);
        if (glowMat) { glowMat.color.copy(lightMid.color); glowMat.opacity = (0.25 + 0.5 * energy(lightMid.color)) * (1 - houseLevel * 0.6); }
        if (spot) { spot.color.copy(lightMid.color); spot.intensity = 30 + 110 * energy(lightMid.color) * (1 - houseLevel * 0.7); }

        // graphics quality switch (shadows + sharper resolution) and automatic fallback on slow phones
        if (fxApplied !== ctl.current.fx) {
          fxApplied = ctl.current.fx;
          renderer.shadowMap.enabled = fxApplied;
          if (spot) spot.castShadow = fxApplied;
          renderer.setPixelRatio(fxApplied ? Math.min(window.devicePixelRatio || 1, maxDpr) : 1);
          resize();
          scene.traverse((o) => { const mm = (o as import("three").Mesh).material; (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => { x.needsUpdate = true; }); });
        }
        if (frames % 4 === 0) renderer.shadowMap.needsUpdate = true;
        frames++; fpsAcc += now - lastFrame; lastFrame = now;
        if (frames >= 60) {
          const fps = 1000 / (fpsAcc / frames);
          frames = 0; fpsAcc = 0;
          if (t > 5 && fps < 30) {
            if (ctl.current.fx) { ctl.current.fx = false; setFx(false); }
            else if (dprScale > 0.7) { dprScale -= 0.2; renderer.setPixelRatio(Math.max(0.6, dprScale)); resize(); }
          }
        }

        const arr = dustGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < DUST; i++) {
          arr[i * 3 + 1] += 0.0016; arr[i * 3] += Math.sin(t * 0.4 + i) * 0.0006;
          if (arr[i * 3 + 1] > dustMaxY) arr[i * 3 + 1] = dustMinY;
        }
        dustGeo.attributes.position.needsUpdate = true;

        // figures pop in, sway slightly, glance at neighbours now and then
        for (const [s, f] of figures) {
          const age = (now - (f.userData.born as number)) / 500;
          f.scale.setScalar(Math.min(1, 0.01 + ease(Math.min(1, age))));
          f.rotation.z = Math.sin(t * 0.8 + s) * 0.03;
          f.rotation.y = faceY + Math.sin(t * 0.3 + s * 2.1) * 0.12;
          const head = f.userData.head as import("three").Object3D | undefined;
          if (head) head.position.y = 1.05 + Math.sin(t * 1.3 + s) * 0.008;
        }
        renderer.render(scene, camera);
      };
      raf = requestAnimationFrame(frame);
      const onVis = () => {
        if (document.hidden) cancelAnimationFrame(raf);
        else raf = requestAnimationFrame(frame);
      };
      document.addEventListener("visibilitychange", onVis);

      cleanup = () => {
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resize);
        mount.removeEventListener("pointerdown", onDown);
        mount.removeEventListener("pointermove", onDrag);
        mount.removeEventListener("pointerup", onUp);
        mount.removeEventListener("pointercancel", onUp);
        document.removeEventListener("visibilitychange", onVis);
        syncRef.current = null;
        scene.traverse((o) => {
          const mesh = o as import("three").Mesh;
          mesh.geometry?.dispose?.();
          const mm = mesh.material as import("three").Material | import("three").Material[] | undefined;
          (Array.isArray(mm) ? mm : mm ? [mm] : []).forEach((x) => x.dispose());
        });
        tex.dispose();
        renderer.dispose();
        renderer.domElement.remove();
        const v = videoElRef.current;
        if (v) { v.pause(); v.removeAttribute("src"); v.load(); videoElRef.current = null; }
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [video.embedUrl, video.id, isFile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const v = videoElRef.current;
      if (!v) return;
      if (e.code === "Space" || e.key === "k") { e.preventDefault(); if (v.ended) ctl.current.replay(); else if (v.paused) { v.play().catch(() => {}); setPlaying(true); } else { v.pause(); setPlaying(false); } }
      else if (e.key === "ArrowLeft" || e.key === "j") seekBy(e.key === "j" ? -10 : -5);
      else if (e.key === "ArrowRight" || e.key === "l") seekBy(e.key === "l" ? 10 : 5);
      else if (e.key === "m") { v.muted = !v.muted; setMuted(v.muted); }
      else if (e.key === "f") rootRef.current?.requestFullscreen?.().catch(() => {});
      else if (e.key === "c") { ctl.current.focus = !ctl.current.focus; setFocus(ctl.current.focus); }
      wake();
    };
    window.addEventListener("keydown", onKey);
    // touch: a tap on the picture toggles the controls (handled in the canvas); mouse: movement wakes them
    const onPtrMove = (e: PointerEvent) => { if (e.pointerType === "mouse") wake(); };
    const onPtrDown = (e: PointerEvent) => { if (e.pointerType === "mouse" || (e.target as HTMLElement).tagName !== "CANVAS") wake(); };
    window.addEventListener("pointermove", onPtrMove);
    window.addEventListener("pointerdown", onPtrDown);
    wake();
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onPtrMove);
      window.removeEventListener("pointerdown", onPtrDown);
      if (uiTimer.current) clearTimeout(uiTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePlay = () => {
    const v = videoElRef.current;
    if (!v) return;
    if (v.ended) { ctl.current.replay(); return; }
    if (v.paused) { v.play().catch(() => {}); setPlaying(true); } else { v.pause(); setPlaying(false); }
  };
  const seekBy = (sec: number) => {
    const v = videoElRef.current;
    if (v?.duration) v.currentTime = Math.min(v.duration, Math.max(0, v.currentTime + sec));
  };
  const cycleSpeed = () => {
    const v = videoElRef.current;
    const list = [1, 1.25, 1.5, 2, 0.75];
    const next = list[(list.indexOf(speed) + 1) % list.length];
    if (v) v.playbackRate = next;
    setSpeed(next);
  };
  const setVolume = (x: number) => {
    const v = videoElRef.current;
    if (v) { v.volume = x; v.muted = x === 0; setMuted(v.muted); }
    setVol(x);
  };
  const fmt = (x: number) => `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, "0")}`;
  const wake = () => {
    setUi(true);
    if (uiTimer.current) clearTimeout(uiTimer.current);
    uiTimer.current = setTimeout(() => setUi(false), 3200);
  };
  toggleUiRef.current = () => {
    if (uiRef.current && playing) { if (uiTimer.current) clearTimeout(uiTimer.current); setUi(false); }
    else wake();
  };
  const toggleFocus = () => {
    const next = !ctl.current.focus;
    ctl.current.focus = next;
    ctl.current.recenter = true;
    setFocus(next);
    // on phones the picture mode goes fullscreen and asks for landscape, so the film fills the screen
    if (window.matchMedia("(pointer: coarse)").matches) {
      const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
      if (next) rootRef.current?.requestFullscreen?.().then(() => o.lock?.("landscape")).catch(() => {});
      else { try { o.unlock?.(); } catch { /* ignore */ } if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {}); }
    }
  };
  const toggleHouse = () => {
    const cur = ctl.current.manual ?? ctl.current.lights;
    ctl.current.manual = cur > 0.5 ? 0 : 1;
  };
  const toggleFx = () => {
    ctl.current.fx = !ctl.current.fx;
    setFx(ctl.current.fx);
  };
  const qLabel = quality >= 2160 ? "4K" : quality >= 1440 ? "2K" : quality > 0 ? `${quality}p` : "";
  const toggleCineSound = () => {
    ctl.current.wet = ctl.current.wet > 0 ? 0 : 1;
    setCineSound(ctl.current.wet > 0);
  };
  const toggleMute = () => {
    const v = videoElRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 overflow-hidden bg-black text-text">
      <div ref={mountRef} className="absolute inset-0" />
      <div className="pointer-events-none absolute inset-0 z-[5] [background:radial-gradient(ellipse_at_center,transparent_55%,rgba(0,0,0,0.55)_100%)]" />
      {loadPct !== null ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/70 text-sm text-muted">
          <p>در حال آماده‌سازی سالن…</p>
          <p dir="ltr" className="text-accent">{loadPct}%</p>
        </div>
      ) : null}
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
        <Link href="/work" className="flex items-center gap-2 rounded-full bg-bg/75 px-4 py-2 text-sm transition hover:text-accent">
          <ArrowRight size={16} /> خروج از سالن
        </Link>
        <div className="flex items-center gap-2">
        {!introDone ? (
          <button type="button" onClick={() => { ctl.current.skip = true; }} className="flex items-center gap-1.5 rounded-full bg-bg/75 px-3 py-2 text-sm transition hover:text-accent">
            <SkipForward size={16} /> رد کردن مقدمه
          </button>
        ) : null}
        <button
          type="button"
          aria-label="فقط تصویر"
          title="فقط تصویر"
          onClick={toggleFocus}
          className={`rounded-full bg-bg/75 p-2.5 transition hover:text-accent ${focus ? "text-accent" : ""}`}
        >
          <Scan size={16} />
        </button>
        {offCenter ? (
          <button type="button" onClick={() => { ctl.current.recenter = true; }} className="flex items-center gap-1.5 rounded-full bg-bg/75 px-3 py-2 text-sm transition hover:text-accent">
            <Crosshair size={16} /> سمت پرده
          </button>
        ) : null}
        <button type="button" aria-label="چراغ‌های سالن" title="روشن/خاموش کردن چراغ‌ها (یا روی چراغ سقف بزن)" onClick={toggleHouse} className="rounded-full bg-bg/75 p-2.5 transition hover:text-accent">
          <Lightbulb size={16} />
        </button>
        <button
          type="button"
          aria-label="جلوه‌های گرافیکی"
          title="جلوه‌های گرافیکی (سایه و بازتاب)"
          onClick={toggleFx}
          className={`rounded-full bg-bg/75 p-2.5 transition hover:text-accent ${fx ? "text-accent" : ""}`}
        >
          <Sparkles size={16} />
        </button>
        <button
          type="button"
          aria-label="تمام‌صفحه"
          onClick={() => rootRef.current?.requestFullscreen?.().catch(() => {})}
          className="rounded-full bg-bg/75 p-2.5 transition hover:text-accent"
        >
          <Maximize2 size={16} />
        </button>
        </div>
      </div>
      {flash ? (
        <div key={flash.id} className={`pointer-events-none absolute top-1/2 z-10 -translate-y-1/2 rounded-full bg-black/55 px-5 py-3 text-lg font-bold tabular-nums ${flash.side === "r" ? "right-[12%]" : "left-[12%]"}`} dir="ltr">
          {flash.side === "r" ? "+10 ⏩" : "⏪ −10"}
        </div>
      ) : null}
      {ended ? (
        <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 bg-gradient-to-t from-black/75 to-transparent p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-16">
          <p className="text-sm text-muted">فیلم تمام شد</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={() => ctl.current.replay()} className="flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-medium text-bg">
              <RotateCcw size={16} /> پخش دوباره
            </button>
            {article ? (
              <Link href={`/articles/${article.slug}`} className="flex items-center gap-2 rounded-full bg-bg/80 px-5 py-2.5 hover:text-accent">
                <BookOpen size={16} /> خواندن مقاله
              </Link>
            ) : null}
            <Link href="/work" className="rounded-full bg-bg/80 px-5 py-2.5 hover:text-accent">خروج از سالن</Link>
          </div>
        </div>
      ) : null}
      {infoOpen ? (
        <div className="absolute inset-0 z-30 flex items-end bg-black/50" onClick={() => setInfoOpen(false)}>
          <div className="max-h-[70%] w-full overflow-y-auto rounded-t-3xl bg-surface p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))]" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20" />
            <h2 className="text-lg font-bold">{video.title}</h2>
            {video.description ? <p className="mt-2 leading-8 text-muted">{video.description}</p> : null}
            {article ? (
              <Link href={`/articles/${article.slug}`} className="mt-4 inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 font-medium text-bg">
                <BookOpen size={16} /> خواندن مقاله کامل
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className={`absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/70 to-transparent px-4 pb-[max(0.4rem,env(safe-area-inset-bottom))] pt-10 transition-opacity duration-500 ${ui || !playing ? "opacity-100" : "opacity-0"}`}>
        {!playing ? (
          <p className="truncate text-xs text-muted">
            {video.title}
            <span className="ms-2 text-accent/80">
              {occupants.length > 0 ? `${(occupants.length + 1).toLocaleString("fa-IR")} نفر توی سالن` : ""}
            </span>
          </p>
        ) : null}
        {isFile ? (
          <div className="mt-3 space-y-2" dir="ltr">
            <div className="flex items-center gap-2 text-xs text-muted">
              <span className="w-10 text-end tabular-nums">{fmt(time.cur)}</span>
              <input
                type="range" min={0} max={1000} value={Math.round(progress * 1000)} aria-label="پیشرفت"
                onChange={(e) => { setProgress(Number(e.target.value) / 1000); const v = videoElRef.current; if (v?.duration) v.currentTime = (Number(e.target.value) / 1000) * v.duration; }}
                className="h-1 flex-1 accent-[var(--accent)]"
              />
              <span className="w-10 tabular-nums">{fmt(time.dur)}</span>
            </div>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => seekBy(-10)} aria-label="۱۰ ثانیه عقب" className="rounded-full bg-bg/75 p-2 hover:text-accent"><Rewind size={16} /></button>
              <button type="button" onClick={togglePlay} aria-label={playing ? "توقف" : "پخش"} className="rounded-full bg-bg/75 p-2.5 hover:text-accent">
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <button type="button" onClick={() => seekBy(10)} aria-label="۱۰ ثانیه جلو" className="rounded-full bg-bg/75 p-2 hover:text-accent"><FastForward size={16} /></button>
              <button type="button" onClick={cycleSpeed} aria-label="سرعت" className="rounded-full bg-bg/75 px-3 py-1.5 text-xs tabular-nums hover:text-accent">{speed}x</button>
              {video.qualities && video.qualities.length > 0 ? (
                <div className="relative">
                  <button type="button" onClick={() => setQOpen((o) => !o)} aria-label="کیفیت ویدیو" className="rounded-full bg-bg/75 px-2.5 py-1.5 text-xs tabular-nums hover:text-accent">
                    {qSel === "auto" ? `خودکار${qLabel ? ` · ${qLabel}` : ""}` : qLabel || "کیفیت"} ⚙
                  </button>
                  {qOpen ? (
                    <ul className="absolute bottom-full start-0 mb-2 min-w-32 overflow-hidden rounded-xl border border-white/10 bg-surface text-xs shadow-xl">
                      {[
                        { key: "auto", label: "خودکار", url: "" },
                        ...[...video.qualities].sort((x, y) => labelHeight(y.label) - labelHeight(x.label)).map((q) => ({ key: q.url, label: q.label, url: q.url })),
                        ...(video.embedUrl ? [{ key: video.embedUrl, label: "اصلی", url: video.embedUrl }] : []),
                      ].map((o) => (
                        <li key={o.key}>
                          <button
                            type="button"
                            onClick={() => { setQSel(o.key); setQOpen(false); ctl.current.setSrc(o.key === "auto" ? autoPick(video) : o.url); }}
                            className={`block w-full px-4 py-2 text-start hover:bg-white/5 ${qSel === o.key ? "text-accent" : ""}`}
                          >
                            {o.label}
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ) : qLabel ? (
                <span title="کیفیت فایل" className="rounded-full bg-bg/75 px-2.5 py-1.5 text-xs tabular-nums text-muted">{qLabel}</span>
              ) : null}
              <span className="flex-1" />
              <button type="button" onClick={() => setInfoOpen(true)} aria-label="توضیحات" className="rounded-full bg-bg/75 p-2 hover:text-accent"><Info size={16} /></button>
              <button
                type="button"
                onClick={toggleCineSound}
                aria-pressed={cineSound}
                title="افکت صدای سالن سینما"
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition ${cineSound ? "bg-accent text-bg" : "bg-bg/75 text-muted hover:text-text"}`}
              >
                <Speaker size={14} /> صدای سینما {cineSound ? "روشن" : "خاموش"}
              </button>
              <input type="range" min={0} max={100} value={Math.round(vol * 100)} onChange={(e) => setVolume(Number(e.target.value) / 100)} aria-label="بلندی صدا" className="hidden h-1 w-24 accent-[var(--accent)] sm:block" />
              <button type="button" onClick={toggleMute} aria-label={muted ? "صدا" : "بی‌صدا"} className="rounded-full bg-bg/75 p-2 hover:text-accent">
                {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
            </div>
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">این ویدیو نمونه است؛ تصویر روی پرده فقط یک نمایش آزمایشی از بازتاب نور است.</p>
        )}
      </div>
    </div>
  );
}
