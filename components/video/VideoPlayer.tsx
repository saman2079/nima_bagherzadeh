"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { Poster } from "@/components/site/Poster";
import { formatDuration } from "@/lib/format";
import type { Video } from "@/lib/types";

// Provider-agnostic wrapper. Phase 4 plugs the real provider embed in here
// (HLS player or iframe) using `video.provider` and `video.providerId`.
export function VideoPlayer({ video }: { video: Video }) {
  const [playing, setPlaying] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-white/10 bg-card shadow-[0_20px_60px_-30px_rgba(0,0,0,0.8)]">
      <div className="relative aspect-video">
        {playing && video.embedUrl && video.provider === "file" ? (
          <video src={video.embedUrl} controls autoPlay playsInline className="absolute inset-0 h-full w-full bg-black" />
        ) : playing && video.embedUrl ? (
          <iframe
            src={video.embedUrl}
            title={video.title}
            className="absolute inset-0 h-full w-full"
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <Poster tone={video.tone} image={video.poster} alt={video.title} className="absolute inset-0">
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`پخش ویدیو: ${video.title}`}
              className="absolute inset-0 flex items-center justify-center"
            >
              <span className="flex h-16 w-16 items-center justify-center rounded-full border border-white/20 bg-bg/50 text-text backdrop-blur transition hover:scale-105 hover:border-accent hover:text-accent">
                <Play className="size-6 fill-current" />
              </span>
            </button>
            {playing && !video.embedUrl ? (
              <p className="absolute inset-x-0 bottom-4 text-center text-sm text-muted">
                این ویدیو نمونه است؛ پخش واقعی در فاز ویدیو فعال می‌شود.
              </p>
            ) : null}
            <span className="absolute bottom-3 start-3 rounded-md bg-bg/70 px-2 py-0.5 text-xs text-text backdrop-blur">
              {formatDuration(video.durationSec)}
            </span>
          </Poster>
        )}
      </div>
      <div className="p-4">
        <h3 className="font-semibold text-text">{video.title}</h3>
        <p className="mt-1 text-sm text-muted">{video.description}</p>
      </div>
    </div>
  );
}
