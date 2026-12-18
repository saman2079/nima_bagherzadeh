"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Hero } from "@/lib/site-settings";

// A portrait lit by one cone of light from a top corner (old projector booth).
// The photo is drawn twice: dim (the dark room) and bright inside a soft conic mask (the cone), so the
// face appears out of the dark exactly where the light lands. The photo is placed by explicit pixel
// maths (focus + zoom, like object-fit: cover), so the admin preview and the live hero match.
// mode "live": lamp-start animation. mode "static": fully lit (admin preview). Animated: opacity only.

type Props = {
  hero: Hero;
  mode?: "live" | "static";
  className?: string;
  onPick?: (xPercentOfPhoto: number, yPercentOfPhoto: number) => void;
};

// [distance along the cone 0-1, offset across the cone -1..1, size px, drift seconds, dx, dy]
const MOTES: [number, number, number, number, number, number][] = [
  [0.12, 0.1, 2, 19, -14, 10], [0.2, -0.4, 1.5, 24, 10, 14], [0.28, 0.5, 2.5, 17, -12, -8], [0.35, -0.1, 1.5, 26, 14, 12],
  [0.42, 0.3, 2, 21, -10, 16], [0.5, -0.6, 1.5, 28, 12, -10], [0.56, 0.0, 2, 23, -16, 8], [0.62, 0.55, 1.5, 18, 9, -14],
  [0.7, -0.3, 2.5, 27, -8, 12], [0.76, 0.2, 1.5, 20, 14, 8], [0.82, -0.5, 2, 25, -12, -12], [0.88, 0.4, 1.5, 22, 10, 12],
  [0.3, 0.8, 2, 29, -14, 10], [0.6, -0.8, 1.5, 16, 12, -8],
];

export function PortraitStage({ hero, mode = "live", className = "", onPick }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const dim = useRef<HTMLDivElement>(null);
  const lit = useRef<HTMLDivElement>(null);
  const haze = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [nat, setNat] = useState({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    setNat({ w: 0, h: 0 });
    if (!hero.photo) return;
    const im = new Image();
    im.onload = () => setNat({ w: im.naturalWidth, h: im.naturalHeight });
    im.src = hero.photo;
  }, [hero.photo]);

  // where the photo sits inside the box (cover + zoom + focus)
  const layout = useMemo(() => {
    if (!size.w || !size.h || !nat.w) return null;
    const scale = Math.max(size.w / nat.w, size.h / nat.h) * hero.zoom;
    const dw = nat.w * scale, dh = nat.h * scale;
    return { dw, dh, left: (size.w - dw) * (hero.focusX / 100), top: (size.h - dh) * (hero.focusY / 100) };
  }, [size, nat, hero.zoom, hero.focusX, hero.focusY]);

  // the cone: apex in the chosen top corner, aimed at the light point (given as % of the photo)
  const cone = useMemo(() => {
    if (!layout) return null;
    const apexX = hero.side === "right" ? size.w : 0;
    const tx = layout.left + (hero.lightX / 100) * layout.dw;
    const ty = layout.top + (hero.lightY / 100) * layout.dh;
    const dx = tx - apexX, dy = ty;
    const deg = ((Math.atan2(dx, -dy) * 180) / Math.PI + 360) % 360; // clockwise from "up"
    const w = hero.spread;
    const from = (deg - w / 2 + 360) % 360;
    const mask = `conic-gradient(from ${from}deg at ${hero.side === "right" ? "100%" : "0%"} 0%, transparent 0deg, rgba(0,0,0,0.5) ${w * 0.19}deg, black ${w * 0.4}deg, black ${w * 0.6}deg, rgba(0,0,0,0.5) ${w * 0.81}deg, transparent ${w}deg, transparent 360deg)`;
    return { mask, apexX, tx, ty, deg, dist: Math.hypot(dx, dy) };
  }, [layout, size.w, hero.side, hero.lightX, hero.lightY, hero.spread]);

  useEffect(() => {
    const d = dim.current, l = lit.current, h = haze.current;
    if (!d || !l || !h || !layout) return;
    if (mode === "static" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.style.opacity = "0.22"; l.style.opacity = "1"; h.style.opacity = "0.9";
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
  }, [mode, layout !== null]); // eslint-disable-line react-hooks/exhaustive-deps

  const photoStyle = layout ? { position: "absolute" as const, left: layout.left, top: layout.top, width: layout.dw, height: layout.dh, maxWidth: "none" } : null;
  const img = photoStyle ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={hero.photo} alt="" style={photoStyle} draggable={false} />
  ) : null;

  const pick = (e: React.PointerEvent) => {
    if (!onPick || !layout || !box.current) return;
    const r = box.current.getBoundingClientRect();
    const x = ((e.clientX - r.left - layout.left) / layout.dw) * 100;
    const y = ((e.clientY - r.top - layout.top) / layout.dh) * 100;
    onPick(Math.max(0, Math.min(100, x)), Math.max(0, Math.min(100, y)));
  };

  return (
    <div ref={box} className={`relative overflow-hidden ${className}`} onPointerDown={onPick ? pick : undefined} style={onPick ? { touchAction: "none", cursor: "crosshair" } : undefined}>
      {hero.photo ? <div ref={dim} className="absolute inset-0 opacity-0">{img}</div> : null}
      {hero.photo && cone ? (
        <div ref={lit} className="absolute inset-0 opacity-0 will-change-[opacity]" style={{ WebkitMaskImage: cone.mask, maskImage: cone.mask }}>
          {img}
        </div>
      ) : null}
      {cone ? (
        <div
          ref={haze}
          className="absolute inset-0 opacity-0 will-change-[opacity]"
          style={{
            WebkitMaskImage: cone.mask,
            maskImage: cone.mask,
            background: `radial-gradient(circle at ${hero.side === "right" ? "100%" : "0%"} 0%, rgba(210,228,255,0.22), rgba(150,200,255,0.07) 55%, transparent 80%)`,
          }}
        />
      ) : null}
      {cone ? (
        <div className="pointer-events-none absolute inset-0">
          {MOTES.map(([t, o, sz, dur, dx, dy], i) => {
            // a point inside the cone: along the axis (t) and sideways (o)
            const r = cone.dist * (0.15 + t * 1.1);
            const a = ((cone.deg + o * hero.spread * 0.35) * Math.PI) / 180;
            const x = cone.apexX + Math.sin(a) * r;
            const y = -Math.cos(a) * r;
            if (x < 0 || y < 0 || x > size.w || y > size.h) return null;
            return <span key={i} className="mote absolute rounded-full bg-white/60" style={{ left: x, top: y, width: sz, height: sz, ["--d" as string]: `${dur}s`, ["--dx" as string]: `${dx}px`, ["--dy" as string]: `${dy}px` }} />;
          })}
        </div>
      ) : null}
      {onPick && cone ? (
        <span className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-accent shadow-[0_0_12px_rgba(224,176,112,0.9)]" style={{ left: cone.tx, top: cone.ty }} />
      ) : null}
    </div>
  );
}
