"use client";

import Link from "next/link";
import { useState } from "react";
import { Play, Zap } from "lucide-react";
import { Poster } from "@/components/site/Poster";
import { formatDuration } from "@/lib/format";
import type { Video } from "@/lib/types";

// Provider-agnostic wrapper. Phase 4 plugs the real provider embed in here
// (HLS player or iframe) using `video.provider` and `video.providerId`.
export function VideoPlayer({ video, postSlug }: { video: Video; postSlug?: string }) {
  const [quick, setQuick] = useState(false);
  const canQuick = !!video.embedUrl;
  const hall = `/watch/${video.id}${postSlug ? `?from=${encodeURIComponent(postSlug)}` : ""}`;

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)]">
      <div className="relative aspect-video">
        {quick && video.embedUrl ? (
          video.provider === "file" ? (
            <video src={video.embedUrl} controls autoPlay playsInline className="absolute inset-0 h-full w-full bg-black" />
          ) : (
            <iframe src={video.embedUrl} title={video.title} className="absolute inset-0 h-full w-full" allow="autoplay; fullscreen; picture-in-picture" allowFullScreen />
          )
        ) : (
        <Poster tone={video.tone} image={video.poster} alt={video.title} className="absolute inset-0">
          <Link
            href={hall}
            aria-label={`ورود به سالن سینما: ${video.title}`}
            className="group absolute inset-0 flex items-center justify-center"
          >
            <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-bg/50 text-text backdrop-blur transition group-hover:scale-110 group-hover:border-accent group-hover:text-accent">
              <Play className="size-6 fill-current" />
            </span>
          </Link>
          <span className="pointer-events-none absolute bottom-3 start-3 rounded-md bg-bg/70 px-2 py-0.5 text-xs text-text backdrop-blur">
            {formatDuration(video.durationSec)}
          </span>
        </Poster>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-text">{video.title}</h3>
        <p className="mt-1 text-sm text-muted">{video.description}</p>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href={hall} className="text-accent hover:underline">تماشا در سالن سینما</Link>
          {canQuick ? (
            <button type="button" onClick={() => setQuick((q) => !q)} className="flex items-center gap-1 text-muted hover:text-text">
              <Zap size={14} /> {quick ? "بستن پخش" : "پخش سریع کنار متن"}
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
