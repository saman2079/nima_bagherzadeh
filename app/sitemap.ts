import type { MetadataRoute } from "next";
import { getPosts, getVideos } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [posts, videos] = await Promise.all([getPosts(), getVideos()]);
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  return [
    ...["", "/articles", "/work", "/about"].map((p) => ({ url: `${base}${p}` })),
    ...posts.map((p) => ({ url: `${base}/articles/${p.slug}`, lastModified: p.publishedAt })),
    ...videos.map((v) => ({ url: `${base}/watch/${v.id}` })),
  ];
}
