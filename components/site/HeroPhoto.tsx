"use client";

import { useEffect, useRef } from "react";

// Full-bleed portrait behind the hero text, lit like a film projector instead of a CSS blink:
// 1) lamp strike: a few weak, warm, irregular flashes while the bulb heats up (picture stays faintly visible),
// 2) steady running at 24 fps with tiny brightness noise, gate weave, rare dips (shutter/reel hiccups),
// 3) film artefacts: grain, a hot-spot in the middle, occasional dust specks and a vertical scratch.
// All values are written straight to the DOM from one rAF loop (no React re-renders).
export function HeroPhoto({ src }: { src: string }) {
  const photo = useRef<HTMLDivElement>(null);
  const warmEl = useRef<HTMLDivElement>(null);
  const hot = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);
  const scratch = useRef<HTMLDivElement>(null);
  const dust = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = warmEl.current, p = photo.current, h = hot.current, b = beam.current, sc = scratch.current, d = dust.current;
    if (!w || !p || !h || !b || !sc || !d) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      p.style.opacity = "1"; h.style.opacity = "0.25"; b.style.opacity = "0.35";
      return;
    }
    // warm-up envelope: [time s, level]; flashes get stronger and longer, with a floor so the face is already readable
    const strike: [number, number][] = [[0, 0.0], [0.25, 0.12], [0.33, 0.55], [0.42, 0.18], [0.7, 0.2], [0.78, 0.7], [0.9, 0.28], [1.25, 0.4], [1.33, 0.85], [1.5, 0.5], [1.9, 0.62], [2.05, 0.95], [2.2, 0.72], [2.7, 0.9], [3.2, 0.97]];
    const env = (t: number) => {
      if (t >= strike[strike.length - 1][0]) return 1;
      for (let i = 1; i < strike.length; i++) {
        if (t <= strike[i][0]) {
          const [t0, v0] = strike[i - 1], [t1, v1] = strike[i];
          // hard steps between frames = flashes, not smooth fades
          return t1 - t0 < 0.15 ? v1 : v0 + (v1 - v0) * ((t - t0) / (t1 - t0)) * 0.35;
        }
      }
      return 1;
    };
    const t0 = performance.now();
    let last = 0, raf = 0, noise = 0, dip = 0, nextDip = 4 + Math.random() * 5, scratchUntil = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 24) return; // film frame rate
      last = now;
      const t = (now - t0) / 1000;
      noise += (Math.random() - 0.5) * 0.06 - noise * 0.35; // smoothed random walk, +-3%
      if (t > nextDip) { dip = 0.22 + Math.random() * 0.15; nextDip = t + 5 + Math.random() * 7; }
      dip *= 0.55;
      const run = t > 3.2;
      const lvl = Math.max(0, Math.min(1, env(t) + (run ? noise - dip : noise * 2)));
      const warm = Math.max(0, 1 - t / 3) * 0.35;
      p.style.opacity = String(Math.max(0.0, lvl));
      w.style.opacity = String(warm);
      const wx = (Math.random() - 0.5) * 1.2, wy = (Math.random() - 0.5) * 1.6; // gate weave, px
      p.style.transform = `translate(${wx}px, ${wy}px) scale(1.012)`;
      h.style.opacity = String(0.4 + lvl * 0.6);
      b.style.opacity = String(Math.min(0.5, lvl * 0.5));
      // scratch: one thin vertical line for ~2 frames, now and then
      if (now > scratchUntil) {
        if (Math.random() < 0.02) { sc.style.insetInlineStart = `${Math.random() * 100}%`; sc.style.opacity = String(0.12 + Math.random() * 0.2); scratchUntil = now + 90; }
        else sc.style.opacity = "0";
      }
      // dust: a few specks that live for one frame
      const specks = d.children;
      for (let i = 0; i < specks.length; i++) {
        const s = specks[i] as HTMLElement;
        if (Math.random() < 0.07) {
          s.style.left = `${Math.random() * 100}%`; s.style.top = `${Math.random() * 100}%`;
          s.style.width = s.style.height = `${1 + Math.random() * 2.5}px`;
          s.style.background = Math.random() < 0.5 ? "rgba(255,255,255,.7)" : "rgba(0,0,0,.8)";
          s.style.opacity = "1";
        } else s.style.opacity = "0";
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div ref={photo} className="absolute inset-0 opacity-0 will-change-[opacity,transform]">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            className="h-full w-full object-cover object-[50%_20%] [mask-image:linear-gradient(to_bottom,black_35%,transparent_95%)] md:object-[50%_25%] md:[-webkit-mask-image:linear-gradient(to_right,transparent_5%,black_60%)] md:[mask-image:linear-gradient(to_right,transparent_5%,black_60%)]"
          />
        ) : null}
      </div>
      {/* tungsten warmth while the lamp heats up (cheaper than a per-frame CSS filter) */}
      <div ref={warmEl} className="absolute inset-0 opacity-0" style={{ background: "rgba(255,170,90,0.28)" }} />
      {/* bulb hot-spot: the middle of a projected image is brighter than the corners */}
      <div ref={hot} className="absolute inset-0 opacity-0" style={{ background: "radial-gradient(ellipse 60% 55% at 50% 38%, rgba(255,244,225,0.22), transparent 70%)" }} />
      {/* faint volumetric cone from the booth */}
      <div ref={beam} className="absolute inset-x-0 top-0 h-[75%] opacity-0 [clip-path:polygon(44%_0,56%_0,100%_100%,0_100%)]" style={{ background: "linear-gradient(180deg, rgba(210,228,255,0.16), rgba(120,190,255,0.03) 70%, transparent)" }} />
      <div className="hero-grain absolute -inset-[10%]" />
      <div ref={scratch} className="absolute inset-y-0 w-px bg-white opacity-0" />
      <div ref={dust} className="absolute inset-0">
        {Array.from({ length: 6 }, (_, i) => <span key={i} className="absolute rounded-full opacity-0" />)}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/55 to-bg/20" />
    </div>
  );
}
