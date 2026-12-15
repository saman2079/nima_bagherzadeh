"use client";

import { useEffect, useRef } from "react";

// Camera-viewfinder overlay for the hero: corner brackets, blinking REC dot, running timecode and
// the settings a cinematographer would read. Static markup + one 1 Hz-ish text update, very cheap.
export function ViewfinderHud() {
  const tc = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const t0 = Date.now();
    const pad = (n: number) => String(n).padStart(2, "0");
    const tick = () => {
      const ms = Date.now() - t0;
      const f = Math.floor((ms % 1000) / (1000 / 24));
      const s = Math.floor(ms / 1000);
      if (tc.current) tc.current.textContent = `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}:${pad(f)}`;
    };
    tick();
    const id = setInterval(tick, 125);
    return () => clearInterval(id);
  }, []);
  const c = "absolute size-5 border-white/40";
  return (
    <div aria-hidden dir="ltr" className="pointer-events-none absolute inset-x-4 inset-y-5 z-0 font-mono text-[10px] tracking-widest text-white/55 md:inset-x-8">
      <span className={`${c} left-0 top-0 border-l border-t`} />
      <span className={`${c} right-0 top-0 border-r border-t`} />
      <span className={`${c} bottom-0 left-0 border-b border-l`} />
      <span className={`${c} bottom-0 right-0 border-b border-r`} />
      <div className="absolute left-7 top-1 flex items-center gap-2">
        <span className="size-2 animate-pulse rounded-full bg-ember shadow-[0_0_10px_2px_rgba(229,72,77,0.7)]" />
        REC <span ref={tc} className="tabular-nums text-white/70">00:00:00:00</span>
      </div>
      <div className="absolute right-7 top-1 hidden sm:block">24 FPS · 1/48 · ISO 800 · 4K</div>
      <div className="absolute bottom-1 left-7 hidden sm:block">A-CAM</div>
      <div className="absolute inset-x-0 top-1/2 flex justify-center opacity-40">
        <span className="h-px w-3 bg-white/60" />
        <span className="absolute -mt-1.5 h-3 w-px bg-white/60" />
      </div>
    </div>
  );
}
