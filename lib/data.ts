import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@/app/generated/prisma/client";
import { getDb } from "@/lib/db";
import type { Post, Video } from "@/lib/types";

// Cache Components is on: every getter is a `use cache` function with an explicit lifetime and tags.
// The admin panel (phase 3) calls revalidateTag("posts", "max") / revalidateTag("videos", "max") after changes.

const paragraphs = z.array(z.string());

const postInclude = {
  videos: { orderBy: { position: "asc" }, select: { videoId: true } },
} satisfies Prisma.PostInclude;

type PostRow = Prisma.PostGetPayload<{ include: typeof postInclude }>;
type VideoRow = Prisma.VideoGetPayload<object>;

function toPost(row: PostRow): Post {
  const parsed = paragraphs.safeParse(row.body);
  return {
    slug: row.slug,
    title: row.title,
    excerpt: row.excerpt,
    cover: row.coverUrl,
    tone: row.tone,
    tags: row.tags,
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
    readingMinutes: row.readingMinutes,
    body: parsed.success ? parsed.data : [],
    videoIds: row.videos.map((v) => v.videoId),
  };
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
