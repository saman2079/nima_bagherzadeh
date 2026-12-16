"use client";

import { useEffect, useRef } from "react";

// Full-bleed portrait behind the hero text, lit like a film projector instead of a CSS blink:
// Natural lamp start: flutter while the bulb warms up (picture faintly visible), then steady light.
// Values are written straight to the DOM from one rAF loop (opacity only, no React re-renders).
export function HeroPhoto({ src }: { src: string }) {
  const photo = useRef<HTMLDivElement>(null);
  const warmEl = useRef<HTMLDivElement>(null);
  const hot = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = warmEl.current, p = photo.current, h = hot.current, b = beam.current;
    if (!w || !p || !h || !b) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      p.style.opacity = "1"; h.style.opacity = "1"; b.style.opacity = "0.4";
      return;
    }
    // Natural lamp start: the bulb strikes, brightness climbs while it flutters (the flutter fades out as
    // the arc stabilises), the picture is already faintly readable, then it holds steady with a barely
    // perceptible slow drift. No shake, no dust, no dropouts.
    const t0 = performance.now();
    let raf = 0, target = Math.random(), n = target, nextPick = 0;
    const smooth = (x: number) => x * x * (3 - 2 * x);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const t = (now - t0) / 1000;
      if (t < 0.2) { p.style.opacity = "0"; return; }
      const base = smooth(Math.min(1, (t - 0.2) / 3.2));
      if (now > nextPick) { target = Math.random(); nextPick = now + 45 + Math.random() * 110; }
      n += (target - n) * 0.35; // flutter, smoothed
      const amp = 0.5 * Math.pow(1 - base, 1.4);
      let lvl = 0.2 + 0.8 * base - amp * n;
      if (base >= 1) lvl = 1 - 0.008 * (1 + Math.sin(t * 4.4)) / 2; // steady, ~1 % slow drift
      lvl = Math.max(0.14, Math.min(1, lvl));
      p.style.opacity = String(lvl);
      w.style.opacity = String(Math.max(0, 1 - base) * 0.9);
      h.style.opacity = String(0.35 + lvl * 0.65);
      b.style.opacity = String(Math.min(0.45, lvl * 0.45));
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      <div ref={photo} className="absolute inset-x-0 top-0 h-[66%] opacity-0 will-change-[opacity,transform] md:inset-0 md:h-auto">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={src}
            alt=""
            className="h-full w-full object-cover object-[50%_8%] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)] md:object-[50%_25%] md:[-webkit-mask-image:linear-gradient(to_right,transparent_5%,black_60%)] md:[mask-image:linear-gradient(to_right,transparent_5%,black_60%)]"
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
      <div className="absolute inset-0 bg-gradient-to-t from-bg from-35% via-bg/70 via-55% to-transparent md:via-bg/55" />
    </div>
  );
}
