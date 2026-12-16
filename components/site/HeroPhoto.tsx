"use client";

import { useEffect, useRef } from "react";

// Full-bleed portrait behind the hero text, lit like a film projector instead of a CSS blink:
// Natural lamp start: flutter while the bulb warms up (picture faintly visible), then steady light.
// Values are written straight to the DOM from one rAF loop (opacity only, no React re-renders).
// [left %, top %, size px, drift seconds, drift x px, drift y px]; fixed values so server and client markup match
const MOTES: [number, number, number, number, number, number][] = [
  [70, 10, 2, 19, -14, 10], [60, 16, 1.5, 24, 10, 14], [52, 24, 2.5, 17, -12, -8], [44, 30, 1.5, 26, 14, 12],
  [36, 36, 2, 21, -10, 16], [28, 42, 1.5, 28, 12, -10], [66, 26, 2, 23, -16, 8], [56, 34, 1.5, 18, 9, -14],
  [46, 42, 2.5, 27, -8, 12], [38, 50, 1.5, 20, 14, 8], [24, 48, 2, 25, -12, -12], [74, 22, 1.5, 22, 10, 12],
  [62, 44, 2, 29, -14, 10], [50, 54, 1.5, 16, 12, -8],
];

export function HeroPhoto({ src }: { src: string }) {
  const photo = useRef<HTMLDivElement>(null);
  const warmEl = useRef<HTMLDivElement>(null);
  const hot = useRef<HTMLDivElement>(null);
  const beam = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const w = warmEl.current, p = photo.current, h = hot.current, b = beam.current;
    if (!w || !p || !h || !b) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      p.style.opacity = "1"; h.style.opacity = "1"; b.style.opacity = "0.8";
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
      h.style.opacity = String(0.2 + lvl * 0.8);
      b.style.opacity = String(Math.min(0.9, lvl * 0.9));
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
      {/* light from the old projector booth, top right: a soft, slightly hazy shaft falling across the face */}
      <div
        ref={beam}
        className="absolute inset-0 opacity-0 will-change-[opacity]"
        style={{
          clipPath: "polygon(97% -2%, 104% 3%, 82% 82%, -6% 50%)",
          background: "linear-gradient(to bottom left, rgba(225,238,255,0.34) 0%, rgba(150,200,255,0.12) 55%, transparent 100%)",
          filter: "blur(14px)",
        }}
      />
      {/* where the shaft lands: a gentle highlight on the side of the face nearest the booth */}
      <div ref={hot} className="absolute inset-0 opacity-0" style={{ background: "radial-gradient(ellipse 42% 30% at 62% 36%, rgba(235,245,255,0.16), transparent 70%)" }} />
      {/* dust drifting slowly inside the shaft */}
      <div aria-hidden className="absolute inset-0">
        {MOTES.map(([x, y, sz, d, dx, dy], i) => (
          <span key={i} className="mote absolute rounded-full bg-white/60" style={{ left: `${x}%`, top: `${y}%`, width: sz, height: sz, ["--d" as string]: `${d}s`, ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px` }} />
        ))}
      </div>
      <div className="hero-grain absolute -inset-[10%]" />
      <div className="absolute inset-0 bg-gradient-to-r from-bg/45 via-transparent to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg from-35% via-bg/70 via-55% to-transparent md:via-bg/55" />
    </div>
  );
}
