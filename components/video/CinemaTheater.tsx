"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Maximize2 } from "lucide-react";
import { Poster } from "@/components/site/Poster";
import { Cinema3D, type Occupant } from "@/components/video/Cinema3D";
import { usePresence } from "@/components/video/usePresence";
import { formatDuration } from "@/lib/format";
import type { Video } from "@/lib/types";

// Cinema hall: lights go down, curtains open, a projector beam and dust fall on the screen,
// the screen glows with the film's colors. Stages are CSS-only; the dust is a tiny canvas.
// Reduced motion skips straight to the opened state without the dust.

type Stage = "dark" | "curtains" | "playing";

export function CinemaTheater({ video }: { video: Video }) {
  const [stage, setStage] = useState<Stage>("dark");
  const [reduced, setReduced] = useState(false);
  const [use3d, setUse3d] = useState(false);
  const [ready, setReady] = useState(false);
  const [demo, setDemo] = useState<Occupant[]>([]);
  const live = usePresence(video.id, use3d);
  const occupants = demo.length > 0 ? demo : live;
  const rootRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const r = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(r);
    const webgl = (() => {
      try {
        const c = document.createElement("canvas");
        return !!(c.getContext("webgl2") || c.getContext("webgl"));
      } catch {
        return false;
      }
    })();
    const can3d = !r && webgl && (video.provider === "file" || video.provider === "mock");
    setUse3d(can3d);
    setReady(true);
    // ?demo=1 fills some seats with sample people (real visitors come with the presence phase)
    if (can3d && new URLSearchParams(window.location.search).has("demo")) {
      const colors = ["#d6a45d", "#7596b5", "#c0504d", "#5aa57b", "#9b7bd1", "#e8edf5"];
      setDemo([0, 2, 3, 6, 7, 9, 11, 13].map((seat, i) => ({ seat, color: colors[i % colors.length] })));
    }
    if (r) {
      setStage("playing");
      return;
    }
    const t1 = setTimeout(() => setStage("curtains"), 900);
    const t2 = setTimeout(() => setStage("playing"), 3000);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    if (stage === "playing") videoRef.current?.play().catch(() => {});
  }, [stage]);

  // floating dust in the projector beam
  useEffect(() => {
    const canvas = dustRef.current;
    if (!canvas || reduced) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let w = 0, h = 0, raf = 0;
    const resize = () => {
      w = canvas.width = canvas.clientWidth;
      h = canvas.height = canvas.clientHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const motes = Array.from({ length: 70 }, () => ({
      x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, v: Math.random() * 0.00025 + 0.00005, o: Math.random() * 0.5 + 0.15,
    }));
    const tick = () => {
      raf = requestAnimationFrame(tick);
      ctx.clearRect(0, 0, w, h);
      for (const m of motes) {
        m.y -= m.v;
        m.x += Math.sin(m.y * 20 + m.x * 6) * 0.00015;
        if (m.y < 0) { m.y = 1; m.x = Math.random(); }
        ctx.fillStyle = `rgba(232,237,245,${m.o})`;
        ctx.beginPath();
        ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [reduced]);

  // decide 2D/3D first, so the 2D curtains never flash before the 3D hall
  if (!ready) return <div className="fixed inset-0 z-50 bg-black" />;
  if (use3d) return <Cinema3D video={video} occupants={occupants} />;

  const open = stage !== "dark";
  const lit = stage === "playing";
  const isFile = video.provider === "file" && video.embedUrl;

  return (
    <div ref={rootRef} className="fixed inset-0 z-50 overflow-hidden bg-black text-text">
      {/* house lights fade */}
      <div
        className="absolute inset-0 transition-opacity duration-[1800ms]"
        style={{ opacity: open ? 0 : 1, background: "radial-gradient(ellipse at 50% 20%, #1b3550 0%, #071321 70%)" }}
      />

      {/* projector beam */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-[85%] transition-opacity duration-[2000ms]"
        style={{
          opacity: lit ? 1 : open ? 0.5 : 0,
          background: "linear-gradient(180deg, rgba(214,164,93,0.0) 0%, rgba(117,150,181,0.10) 40%, rgba(232,237,245,0.12) 100%)",
          clipPath: "polygon(48% 0, 52% 0, 88% 100%, 12% 100%)",
          filter: "blur(18px)",
        }}
      />
      <canvas ref={dustRef} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />

      {/* screen */}
      <div className="absolute inset-x-0 top-[9%] mx-auto w-[min(92vw,1100px)]">
        <div
          className="relative aspect-video overflow-hidden rounded-md bg-black transition-all duration-[2000ms]"
          style={{
            boxShadow: lit
              ? "0 0 120px 30px rgba(117,150,181,0.35), 0 0 260px 80px rgba(214,164,93,0.12)"
              : "0 0 0 0 rgba(0,0,0,0)",
          }}
        >
          {isFile ? (
            <video ref={videoRef} src={video.embedUrl!} controls playsInline poster={video.poster ?? undefined} className="absolute inset-0 h-full w-full bg-black" />
          ) : video.embedUrl && lit ? (
            <iframe src={video.embedUrl} title={video.title} className="absolute inset-0 h-full w-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
          ) : (
            <Poster tone={video.tone} image={video.poster} alt={video.title} className="absolute inset-0">
              {lit && !video.embedUrl ? (
                <p className="absolute inset-x-0 bottom-6 text-center text-sm text-muted">این ویدیو نمونه است؛ فایل واقعی از پنل اضافه میشود.</p>
              ) : null}
            </Poster>
          )}
        </div>

        <div className={`mt-6 transition-opacity duration-1000 ${lit ? "opacity-100" : "opacity-0"}`}>
          <h1 className="text-xl font-bold md:text-2xl">{video.title}</h1>
          <p className="mt-1 text-sm text-muted">
            {formatDuration(video.durationSec)} · {video.description}
          </p>
        </div>
      </div>

      {/* curtains */}
      <div
        className="pointer-events-none absolute inset-y-0 start-0 w-1/2 transition-transform duration-[2200ms] ease-in-out"
        style={{
          transform: stage === "dark" ? "translateX(0)" : "translateX(100%)",
          background: "repeating-linear-gradient(90deg, #3a0f14 0 22px, #5a1820 22px 44px)",
          boxShadow: "inset -30px 0 60px rgba(0,0,0,0.6)",
        }}
      />
      <div
        className="pointer-events-none absolute inset-y-0 end-0 w-1/2 transition-transform duration-[2200ms] ease-in-out"
        style={{
          transform: stage === "dark" ? "translateX(0)" : "translateX(-100%)",
          background: "repeating-linear-gradient(90deg, #5a1820 0 22px, #3a0f14 22px 44px)",
          boxShadow: "inset 30px 0 60px rgba(0,0,0,0.6)",
        }}
      />

      {/* seat rows */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[22%]" aria-hidden>
        {[0, 1].map((row) => (
          <div key={row} className="absolute inset-x-0 flex justify-center gap-3" style={{ bottom: `${row * 38 - 14}%`, opacity: 0.9 - row * 0.2 }}>
            {Array.from({ length: 14 }, (_, i) => (
              <span key={i} className="block h-16 w-14 rounded-t-3xl bg-[#05090f]" style={{ transform: `scale(${1 + row * 0.25})`, boxShadow: "0 -2px 0 rgba(117,150,181,0.08)" }} />
            ))}
          </div>
        ))}
      </div>

      {/* controls */}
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
    </div>
  );
}
