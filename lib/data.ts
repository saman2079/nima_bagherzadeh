import { cacheLife, cacheTag } from "next/cache";
import type { Prisma } from "@/app/generated/prisma/client";
import { getDb } from "@/lib/db";
import { normalizeBody } from "@/lib/richtext";
import type { Post, Video } from "@/lib/types";

// Cache Components is on: every getter is a `use cache` function with an explicit lifetime and tags.
// The admin panel calls updateTag("posts" | "videos" | `post:<slug>`) after changes.

const postInclude = {
  videos: { orderBy: { position: "asc" }, select: { videoId: true } },
} satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: typeof postInclude }>;
type VideoRow = Prisma.VideoGetPayload<object>;

function toPost(row: PostRow): Post {
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    cover: row.coverUrl,
    tone: row.tone,
    tags: row.tags,
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
    readingMinutes: row.readingMinutes,
    body: normalizeBody(row.body),
    videoIds: row.videos.map((v) => v.videoId),
  };
}

export function parseQualities(v: unknown): { label: string; url: string }[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((q): q is { label: string; url: string } => !!q && typeof q.label === "string" && typeof q.url === "string" && q.url !== "")
    .map((q) => ({ label: q.label, url: q.url }));
}

function toVideo(row: VideoRow): Video {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    durationSec: row.durationSec,
    poster: row.posterUrl,
    tone: row.tone,
    provider: row.provider,
    providerId: row.providerId,
    embedUrl: row.embedUrl,
    qualities: parseQualities(row.qualities),
  };
}

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts");

  const rows = await getDb().post.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { publishedAt: "desc" },
    include: postInclude,
  });
  return rows.map(toPost);
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("posts", `post:${slug}`);

  const row = await getDb().post.findFirst({
    where: { slug, status: "PUBLISHED" },
    include: postInclude,
  });
  return row ? toPost(row) : null;
}

export async function getVideos(): Promise<Video[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("videos");

  const rows = await getDb().video.findMany({
    where: { isPublished: true },
    orderBy: { createdAt: "desc" },
  });
  return rows.map(toVideo);
}

export async function getVideosForPost(post: Post): Promise<Video[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("videos", `post:${post.slug}`);

  const rows = await getDb().video.findMany({
    where: { id: { in: post.videoIds }, isPublished: true },
  });
  // keep the series order defined on the article
  return post.videoIds
    .map((id) => rows.find((r) => r.id === id))
    .filter((r): r is VideoRow => Boolean(r))
    .map(toVideo);
}

export type Profile = { bio: string; instagram: string; photo: string };

export async function getProfile(): Promise<Profile> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const row = await getDb().setting.findUnique({ where: { key: "profile" } });
  const v = (row?.value ?? {}) as Partial<Profile>;
  return {
    bio: typeof v.bio === "string" ? v.bio : "",
    instagram: typeof v.instagram === "string" ? v.instagram : "",
    photo: typeof v.photo === "string" ? v.photo : "",
  };
}

export async function getCinematicVideoUrl(): Promise<string | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");

  const row = await getDb().setting.findUnique({ where: { key: "cinematic" } });
  const v = (row?.value ?? {}) as { videoUrl?: unknown };
  return typeof v.videoUrl === "string" && v.videoUrl ? v.videoUrl : null;
}

export async function getVideo(id: string): Promise<Video | null> {
  "use cache";
  cacheLife("hours");
  cacheTag("videos");

  const row = await getDb().video.findFirst({ where: { id, isPublished: true } });
  return row ? toVideo(row) : null;
}
