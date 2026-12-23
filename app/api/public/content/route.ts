import { getCinematicVideoUrl, getPosts, getProfile, getVideos } from "@/lib/data";
import { getContact, getContent, getHero } from "@/lib/site-settings";

// Read-only snapshot of everything the public site shows. This is the contract for the move to the
// client's shared hosting (docs/HOSTING.md): the static build reads it first, a PHP API serves the
// same shape later. Only published data; bump `version` on breaking changes.
export async function GET() {
  const [posts, videos, profile, contact, hero, content, cinematicVideoUrl] = await Promise.all([
    getPosts(),
    getVideos(),
    getProfile(),
    getContact(),
    getHero(),
    getContent(),
    getCinematicVideoUrl(),
  ]);
  const published = new Set(videos.map((v) => v.id));

  return Response.json({
    version: 1,
    posts: posts.map((p) => ({ ...p, videoIds: p.videoIds.filter((id) => published.has(id)) })),
    videos,
    settings: { bio: profile.bio, contact, hero, content, cinematicVideoUrl },
  });
}
