"use client";

import { useEffect, useRef } from "react";

// Fullscreen WebGL background (raw WebGL, no packages). A short muted looping video is uploaded as a
// texture and graded in a fragment shader (blue-hour grade, grain, vignette, scroll/mouse parallax).
// Without a video it renders an animated blue-hour gradient. Reduced motion, small screens and
// missing WebGL render nothing, so the plain CSS body gradient stays.

const VERT = `attribute vec2 p; varying vec2 v; void main(){ v = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;

const FRAG = `
precision mediump float;
varying vec2 v;
uniform sampler2D uTex;
uniform float uHasVideo, uTime, uScroll, uAspect, uVidAspect;
uniform vec2 uMouse;

float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}

void main(){
  vec2 uv = v;
  vec3 navy = vec3(0.027,0.075,0.129), blue = vec3(0.259,0.404,0.525), haze = vec3(0.459,0.588,0.710), gold = vec3(0.839,0.643,0.365);
  vec3 col;

  if (uHasVideo > 0.5) {
    // cover-fit + parallax
    vec2 s = uAspect > uVidAspect ? vec2(1., uVidAspect/uAspect) : vec2(uAspect/uVidAspect, 1.);
    vec2 t = (uv - 0.5) * s * 0.92 + 0.5;
    t += uMouse * 0.012 + vec2(0., uScroll * 0.04);
    t.y = 1.0 - t.y;
    vec3 c = texture2D(uTex, clamp(t, 0.001, 0.999)).rgb;
    float l = dot(c, vec3(0.299,0.587,0.114));
    // blue-hour grade: cool shadows, warm highlights, lifted blacks
    col = mix(navy, c, 0.85);
    col = mix(col * vec3(0.8,0.92,1.1), col * vec3(1.1,1.0,0.88), smoothstep(0.35,0.85,l));
    col = (col - 0.5) * 1.08 + 0.5;
  } else {
    vec2 q = uv * vec2(uAspect, 1.) * 1.6;
    float n = noise(q + vec2(uTime*0.03, uScroll*0.5)) * 0.6 + noise(q*2.3 - uTime*0.02) * 0.4;
    col = mix(navy, blue * 0.55, smoothstep(0.2, 0.9, n) * (1.0 - uv.y*0.7));
    col += haze * 0.12 * pow(1.0 - length(uv - vec2(0.3 + uMouse.x*0.03, 0.8)), 3.0);
    col += gold * 0.06 * pow(max(0.0, 1.0 - length(uv - vec2(0.75, 0.12))*1.6), 2.0);
  }

  // darken so text stays readable, vignette, film grain
  col = mix(navy, col, 0.5);
  col *= 1.0 - 0.55 * smoothstep(0.35, 0.95, length(uv - 0.5) * 1.25);
  col += (hash(uv * 900. + fract(uTime) * 60.) - 0.5) * 0.045;
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl: WebGLRenderingContext, type: number, src: string) {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
}

export function CinematicLayer({ videoUrl }: { videoUrl: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(max-width: 767px)").matches) return;

    const gl = canvas.getContext("webgl", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;

    const vs = compile(gl, gl.VERTEX_SHADER, VERT);
    const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (n: string) => gl.getUniformLocation(prog, n);
    const uni = {
      hasVideo: u("uHasVideo"), time: u("uTime"), scroll: u("uScroll"), aspect: u("uAspect"),
      vidAspect: u("uVidAspect"), mouse: u("uMouse"),
    };

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    let video: HTMLVideoElement | null = null;
    if (videoUrl) {
      video = document.createElement("video");
      video.src = videoUrl;
      video.crossOrigin = "anonymous";
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      video.play().catch(() => {});
    }

    let w = 0, h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = Math.round(window.innerWidth * dpr * 0.75);
      h = Math.round(window.innerHeight * dpr * 0.75);
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    resize();

    const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    const onMove = (e: PointerEvent) => {
      mouse.tx = e.clientX / window.innerWidth - 0.5;
      mouse.ty = 0.5 - e.clientY / window.innerHeight;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("resize", resize);

    let raf = 0;
    const start = performance.now();
    const frame = () => {
      raf = requestAnimationFrame(frame);
      const t = (performance.now() - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.05;
      mouse.y += (mouse.ty - mouse.y) * 0.05;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

      let has = 0;
      if (video && video.readyState >= 2 && video.videoWidth > 0) {
        gl.bindTexture(gl.TEXTURE_2D, tex);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
          has = 1;
          gl.uniform1f(uni.vidAspect, video.videoWidth / video.videoHeight);
        } catch {
          video = null; // e.g. CORS-tainted: fall back to the shader-only look
        }
      }
      gl.uniform1f(uni.hasVideo, has);
      gl.uniform1f(uni.time, t);
      gl.uniform1f(uni.scroll, window.scrollY / maxScroll);
      gl.uniform1f(uni.aspect, w / h);
      gl.uniform2f(uni.mouse, mouse.x, mouse.y);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    raf = requestAnimationFrame(frame);

    const onVis = () => {
      if (document.hidden) {
        cancelAnimationFrame(raf);
        video?.pause();
      } else {
        raf = requestAnimationFrame(frame);
        video?.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVis);
      video?.pause();
      video?.removeAttribute("src");
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, [videoUrl]);

  return <canvas ref={canvasRef} aria-hidden className="pointer-events-none fixed inset-0 -z-10 h-full w-full" />;
}
