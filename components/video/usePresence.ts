"use client";

import { useEffect, useState } from "react";
import type { Occupant } from "@/components/video/Cinema3D";

function visitorId(): string {
  try {
    const k = "cinema_visitor";
    let id = localStorage.getItem(k);
    if (!id) {
      id = crypto.randomUUID();
      localStorage.setItem(k, id);
    }
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

// Heartbeat every 6s while the tab is visible; other visitors come back as occupied seats.
export function usePresence(videoId: string, enabled: boolean): Occupant[] {
  const [others, setOthers] = useState<Occupant[]>([]);

  useEffect(() => {
    if (!enabled || videoId === "__placeholder") return;
    const id = visitorId();
    let stopped = false;
    const beat = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/presence", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ videoId, visitorId: id }),
        });
        if (!r.ok || stopped) return;
        const d = (await r.json()) as { occupants: Occupant[] };
        setOthers(d.occupants);
      } catch { /* offline: keep the last picture */ }
    };
    beat();
    const t = setInterval(beat, 6000);
    const leave = () => navigator.sendBeacon?.("/api/presence", JSON.stringify({ videoId, visitorId: id, leave: true }));
    window.addEventListener("pagehide", leave);
    return () => {
      stopped = true;
      clearInterval(t);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, [videoId, enabled]);

  return others;
}
