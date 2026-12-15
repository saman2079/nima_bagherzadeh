import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/lib/db";

// Heartbeat endpoint for the 3D cinema: a visitor claims a seat for a video, refreshes it every few
// seconds and gets back everybody else sitting there. No personal data: only a random id and a colour.

const SEATS = 42; // 6 rows x 7 seats in hall.glb
const VIEWER_SEAT = 19; // every visitor's own camera sits here, nobody else is assigned to it
const TTL_MS = 25_000;
const COLORS = ["#d6a45d", "#7596b5", "#c0504d", "#5aa57b", "#9b7bd1", "#e8edf5", "#e07a5f", "#4cc9f0"];

const bodySchema = z.object({
  videoId: z.string().min(1).max(64),
  visitorId: z.string().regex(/^[a-zA-Z0-9-]{8,64}$/),
  leave: z.boolean().optional(),
});

function colorFor(id: string) {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

export async function POST(request: Request) {
  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad request" }, { status: 400 });
  const { videoId, visitorId, leave } = parsed.data;
  const db = getDb();

  if (leave) {
    await db.presence.deleteMany({ where: { videoId, visitorId } });
    return NextResponse.json({ ok: true });
  }

  const video = await db.video.findUnique({ where: { id: videoId }, select: { id: true } });
  if (!video) return NextResponse.json({ error: "not found" }, { status: 404 });

  const now = new Date();
  await db.presence.deleteMany({ where: { videoId, lastSeen: { lt: new Date(now.getTime() - TTL_MS) } } });

  const existing = await db.presence.findUnique({ where: { videoId_visitorId: { videoId, visitorId } } });
  if (existing) {
    await db.presence.update({ where: { id: existing.id }, data: { lastSeen: now } });
  } else {
    for (let attempt = 0; attempt < 6; attempt++) {
      const taken = new Set((await db.presence.findMany({ where: { videoId }, select: { seat: true } })).map((r) => r.seat));
      const free: number[] = [];
      for (let i = 0; i < SEATS; i++) if (i !== VIEWER_SEAT && !taken.has(i)) free.push(i);
      if (free.length === 0) break; // hall is full, the visitor just watches
      try {
        await db.presence.create({ data: { videoId, visitorId, seat: free[Math.floor(Math.random() * free.length)], color: colorFor(visitorId), lastSeen: now } });
        break;
      } catch (e) {
        if ((e as { code?: string }).code !== "P2002") throw e; // seat or visitor row raced, try again
      }
    }
  }

  const rows = await db.presence.findMany({ where: { videoId, visitorId: { not: visitorId } }, select: { seat: true, color: true } });
  return NextResponse.json({ occupants: rows });
}
