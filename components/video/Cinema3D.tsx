"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Maximize2, Pause, Play, Volume2, VolumeX } from "lucide-react";
import type { Video } from "@/lib/types";

// 3D cinema hall (three.js, loaded lazily). A small room with 3 rows x 5 seats. The screen shows the video
// (file provider) or an animated demo picture (mock provider). Every few frames the picture is down-sampled to
// a few pixels and its average colour drives two point lights next to the screen, so the room, seats and
// people are lit by the film. Occupied seats get a small cute figure (procedural, or /models/person.glb).
// The viewer sits in seat VIEWER_SEAT (camera). Optional /models/hall.glb replaces the room.

export type Occupant = { seat: number; color: string };

const COLS = 5;
const ROWS = 3;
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
  const syncRef = useRef<(() => void) | null>(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [progress, setProgress] = useState(0);
  const isFile = video.provider === "file" && !!video.embedUrl;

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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      mount.appendChild(renderer.domElement);
      renderer.domElement.style.cssText = "position:absolute;inset:0;width:100%;height:100%";

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x03060b);
      scene.fog = new THREE.Fog(0x03060b, 8, 18);
      const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 60);
      const baseFov = () => (mount.clientWidth / Math.max(1, mount.clientHeight) < 1 ? 82 : 58);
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
        v.src = video.embedUrl!;
        v.crossOrigin = "anonymous";
        v.playsInline = true;
        v.loop = true;
        v.preload = "auto";
        videoElRef.current = v;
        v.addEventListener("timeupdate", () => setProgress(v.duration ? v.currentTime / v.duration : 0));
        v.play().then(() => setPlaying(true)).catch(() => {
          v.muted = true;
          setMuted(true);
          v.play().catch(() => setPlaying(false));
        });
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
      const seatPts = Array.from({ length: SEAT_COUNT }, (_, i) => { const q = seatPos(i); return { x: q.x, y: q.y + 0.4, z: q.z }; });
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
      const dustGeo = new THREE.BufferGeometry();
      const dp = new Float32Array(DUST * 3);
      for (let i = 0; i < DUST; i++) { dp[i * 3] = (Math.random() - 0.5) * 5; dp[i * 3 + 1] = Math.random() * 4.5; dp[i * 3 + 2] = -2.5 + Math.random() * 9; }
      dustGeo.setAttribute("position", new THREE.BufferAttribute(dp, 3));
      const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xdfe8f5, size: 0.035, transparent: true, opacity: 0.55, depthWrite: false }));
      scene.add(dust);

      // ---- people
      const loader = new GLTFLoader();
      const tryLoad = (url: string) =>
        fetch(url, { method: "HEAD" }).then((r) => (r.ok ? loader.loadAsync(url) : null)).catch(() => null);
      const personModel = await tryLoad("/models/person.glb");
      if (disposed) { renderer.dispose(); return; }
      const hallModel = await tryLoad("/models/hall.glb");
      if (disposed) { renderer.dispose(); return; }
      if (hallModel) {
        room.visible = false;
        scene.add(hallModel.scene);
        hallModel.scene.updateMatrixWorld(true);
        let glbScreen: import("three").Mesh | null = null;
        hallModel.scene.traverse((o) => {
          if (!glbScreen && (o as import("three").Mesh).isMesh && /screen/i.test(o.name)) glbScreen = o as import("three").Mesh;
          const m = /^seat[_-]?(\d+)$/i.exec(o.name);
          if (m && Number(m[1]) < SEAT_COUNT) {
            const w = o.getWorldPosition(new THREE.Vector3());
            seatPts[Number(m[1])] = { x: w.x, y: w.y, z: w.z };
          }
          if (/^(viewer|eye|camera)$/i.test(o.name)) {
            const w = o.getWorldPosition(new THREE.Vector3());
            camHome.copy(w);
          }
        });
        const gs = glbScreen as import("three").Mesh | null;
        if (gs) {
          tex.flipY = false; // glTF UVs start at the top-left
          tex.needsUpdate = true;
          gs.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
          const c = new THREE.Box3().setFromObject(gs).getCenter(new THREE.Vector3());
          look.copy(c);
        }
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
        const want = new Map(occRef.current.filter((o) => o.seat !== VIEWER_SEAT && o.seat >= 0 && o.seat < SEAT_COUNT).map((o) => [o.seat, o]));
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
      const onMove = (e: PointerEvent) => { m.tx = (e.clientX / window.innerWidth - 0.5) * 2; m.ty = (e.clientY / window.innerHeight - 0.5) * 2; };
      window.addEventListener("pointermove", onMove);

      const t0 = performance.now();
      let raf = 0;
      const ease = (x: number) => 1 - Math.pow(1 - x, 3);
      const frame = () => {
        raf = requestAnimationFrame(frame);
        const now = performance.now(), t = (now - t0) / 1000;

        // intro walk to the seat (4s), then gentle look-around
        const k = ease(Math.min(1, t / 4));
        camera.position.lerpVectors(new THREE.Vector3(0, 2.4, 7.0), camHome, k);
        m.x += (m.tx - m.x) * 0.04; m.y += (m.ty - m.y) * 0.04;
        camera.lookAt(look.x + m.x * 2.2, look.y - m.y * 0.9, look.z);

        if (drawDemo) { drawDemo(t); tex.needsUpdate = true; }
        if (now - lastSample > 90 && sampleOk) {
          lastSample = now;
          sample();
        }
        const energy = (c: import("three").Color) => 0.25 + (c.r + c.g + c.b) / 3 * 1.6;
        lightL.color.lerp(avg.l, 0.2); lightR.color.lerp(avg.r, 0.2);
        lightMid.color.copy(lightL.color).lerp(lightR.color, 0.5);
        lightL.intensity = 8 + 30 * energy(avg.l); lightR.intensity = 8 + 30 * energy(avg.r);
        lightMid.intensity = 3 + 12 * energy(lightMid.color);
        (beam.material as import("three").MeshBasicMaterial).color.copy(lightMid.color).lerp(new THREE.Color(0xbcd0ea), 0.5);

        const arr = dustGeo.attributes.position.array as Float32Array;
        for (let i = 0; i < DUST; i++) {
          arr[i * 3 + 1] += 0.0016; arr[i * 3] += Math.sin(t * 0.4 + i) * 0.0006;
          if (arr[i * 3 + 1] > 4.5) arr[i * 3 + 1] = 0;
        }
        dustGeo.attributes.position.needsUpdate = true;

        // figures pop in, sway slightly, glance at neighbours now and then
        for (const [s, f] of figures) {
          const age = (now - (f.userData.born as number)) / 500;
          f.scale.setScalar(Math.min(1, 0.01 + ease(Math.min(1, age))));
          f.rotation.z = Math.sin(t * 0.8 + s) * 0.03;
          f.rotation.y = Math.sin(t * 0.3 + s * 2.1) * 0.12;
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
        window.removeEventListener("pointermove", onMove);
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

  const togglePlay = () => {
    const v = videoElRef.current;
    if (!v) return;
    if (v.paused) { v.play().catch(() => {}); setPlaying(true); } else { v.pause(); setPlaying(false); }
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
      <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between p-4">
        <Link href="/work" className="flex items-center gap-2 rounded-full bg-bg/60 px-4 py-2 text-sm backdrop-blur transition hover:text-accent">
          <ArrowRight size={16} /> خروج از سالن
        </Link>
        <button
          type="button"
          aria-label="تمام‌صفحه"
          onClick={() => rootRef.current?.requestFullscreen?.().catch(() => {})}
          className="rounded-full bg-bg/60 p-2.5 backdrop-blur transition hover:text-accent"
        >
          <Maximize2 size={16} />
        </button>
      </div>
      <div className="absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-black/80 to-transparent p-4 pt-12">
        <h1 className="text-lg font-bold md:text-xl">{video.title}</h1>
        <p className="mt-0.5 text-sm text-muted">{video.description}</p>
        {isFile ? (
          <div className="mt-3 flex items-center gap-3">
            <button type="button" onClick={togglePlay} aria-label={playing ? "توقف" : "پخش"} className="rounded-full bg-bg/60 p-2 backdrop-blur hover:text-accent">
              {playing ? <Pause size={16} /> : <Play size={16} />}
            </button>
            <input
              type="range" min={0} max={1000} value={Math.round(progress * 1000)} aria-label="پیشرفت" dir="ltr"
              onChange={(e) => { const v = videoElRef.current; if (v?.duration) v.currentTime = (Number(e.target.value) / 1000) * v.duration; }}
              className="h-1 flex-1 accent-[var(--accent)]"
            />
            <button type="button" onClick={toggleMute} aria-label={muted ? "صدا" : "بی‌صدا"} className="rounded-full bg-bg/60 p-2 backdrop-blur hover:text-accent">
              {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
            </button>
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">این ویدیو نمونه است؛ تصویر روی پرده فقط یک نمایش آزمایشی از بازتاب نور است.</p>
        )}
      </div>
    </div>
  );
}
