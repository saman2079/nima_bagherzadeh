import { getDb } from "@/lib/db";

// Uncached reads for the admin panel (includes drafts and unpublished videos).
// Always call requireAdmin() before using these.

export async function adminListPosts() {
  return getDb().post.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, slug: true, title: true, status: true, updatedAt: true, _count: { select: { videos: true } } },
  });
}

export async function adminGetPost(id: string) {
  return getDb().post.findUnique({
    where: { id },
    include: { videos: { orderBy: { position: "asc" }, select: { videoId: true } } },
  });
}

export async function adminListVideos() {
  return getDb().video.findMany({
    orderBy: { createdAt: "desc" },
    select: { id: true, title: true, durationSec: true, provider: true, isPublished: true, _count: { select: { posts: true } } },
  });
}

export async function adminGetVideo(id: string) {
  return getDb().video.findUnique({ where: { id } });
}

export async function adminGetProfile() {
  const row = await getDb().setting.findUnique({ where: { key: "profile" } });
  const v = (row?.value ?? {}) as { bio?: unknown; instagram?: unknown; photo?: unknown };
  return {
    bio: typeof v.bio === "string" ? v.bio : "",
    instagram: typeof v.instagram === "string" ? v.instagram : "",
    photo: typeof v.photo === "string" ? v.photo : "",
  };
}

export async function adminGetCinematic() {
  const row = await getDb().setting.findUnique({ where: { key: "cinematic" } });
  const v = (row?.value ?? {}) as { videoUrl?: unknown };
  return { videoUrl: typeof v.videoUrl === "string" ? v.videoUrl : "" };
}
