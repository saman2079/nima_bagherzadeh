"use client";

import { useEffect, useRef } from "react";

// Dark portrait, lit by a single cone of light from an old projector booth in the top-right corner.
// The same photo is stacked twice: a dim copy (the room in the dark) and a bright copy that is only
// visible inside a soft conic mask (the cone). When the lamp starts, the cone flutters on and the
// face appears out of the dark where the light falls. Everything animated is opacity only.
const MOTES: [number, number, number, number, number, number][] = [
  // [left %, top %, size px, drift seconds, drift x px, drift y px] - placed inside the cone
  [84, 8, 2, 19, -14, 10], [76, 14, 1.5, 24, 10, 14], [68, 24, 2.5, 17, -12, -8], [60, 28, 1.5, 26, 14, 12],
  [52, 34, 2, 21, -10, 16], [44, 40, 1.5, 28, 12, -10], [72, 30, 2, 23, -16, 8], [64, 20, 1.5, 18, 9, -14],
  [56, 44, 2.5, 27, -8, 12], [48, 26, 1.5, 20, 14, 8], [40, 50, 2, 25, -12, -12], [80, 22, 1.5, 22, 10, 12],
  [66, 38, 2, 29, -14, 10], [58, 52, 1.5, 16, 12, -8],
];

// cone from the top-right corner toward the lower left, soft on both sides
const CONE = "conic-gradient(from 196deg at 100% 0%, transparent 0deg, rgba(0,0,0,0.5) 14deg, black 30deg, black 42deg, rgba(0,0,0,0.5) 58deg, transparent 74deg, transparent 360deg)";

export function HeroPhoto({ src }: { src: string }) {
  const dim = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const haze = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const d = dim.current, l = lit.current, h = haze.current;
    if (!d || !l || !h) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.style.opacity = "0.22"; l.style.opacity = "1"; h.style.opacity = "0.8";
      return;
    }
    // lamp start: the cone climbs to full strength over ~3.4 s while it flutters; the flutter dies out
    const t0 = performance.now();
    let raf = 0, target = Math.random(), n = target, nextPick = 0;
    const smooth = (x: number) => x * x * (3 - 2 * x);
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const t = (now - t0) / 1000;
      d.style.opacity = String(0.22 * smooth(Math.min(1, t / 1.2)));
      if (t < 0.5) { l.style.opacity = "0"; h.style.opacity = "0"; return; }
      const base = smooth(Math.min(1, (t - 0.5) / 3.2));
      if (now > nextPick) { target = Math.random(); nextPick = now + 45 + Math.random() * 110; }
      n += (target - n) * 0.35;
      let lvl = 0.1 + 0.9 * base - 0.6 * Math.pow(1 - base, 1.3) * n;
      if (base >= 1) lvl = 1 - 0.008 * (1 + Math.sin(t * 4.4)) / 2;
      lvl = Math.max(0, Math.min(1, lvl));
      l.style.opacity = String(lvl);
      h.style.opacity = String(lvl * 0.9);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  const img = (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      className="h-full w-full object-cover object-[50%_8%] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)] md:object-[50%_25%] md:[-webkit-mask-image:linear-gradient(to_right,transparent_5%,black_60%)] md:[mask-image:linear-gradient(to_right,transparent_5%,black_60%)]"
    />
  );
  const box = "absolute inset-x-0 top-0 h-[66%] md:inset-0 md:h-auto";

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {src ? <div ref={dim} className={`${box} opacity-0`}>{img}</div> : null}
      {src ? (
        <div ref={lit} className={`${box} opacity-0 will-change-[opacity]`} style={{ WebkitMaskImage: CONE, maskImage: CONE }}>
          {img}
        </div>
      ) : null}
      {/* faint haze inside the cone so the beam itself can be seen crossing the dark room */}
      <div
        ref={haze}
        className={`${box} opacity-0 will-change-[opacity]`}
        style={{
          WebkitMaskImage: CONE,
          maskImage: CONE,
          background: "radial-gradient(circle at 100% 0%, rgba(210,228,255,0.22), rgba(150,200,255,0.07) 55%, transparent 80%)",
        }}
      />
      <div className={box}>
        {MOTES.map(([x, y, sz, dur, dx, dy], i) => (
          <span key={i} className="mote absolute rounded-full bg-white/60" style={{ left: `${x}%`, top: `${y}%`, width: sz, height: sz, ["--d" as string]: `${dur}s`, ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px` }} />
        ))}
      </div>
      <div className="hero-grain absolute -inset-[10%]" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg from-35% via-bg/70 via-55% to-transparent md:via-bg/55" />
    </div>
  );
}
