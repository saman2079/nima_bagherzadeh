import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../app/generated/prisma/client";
import { samplePosts, sampleVideos } from "../lib/mock-data";

// Fills an empty database with demo content. Safe to re-run (upserts by id/slug).
// Run: npm run db:seed (needs DATABASE_URL in .env)

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString }) });

async function main() {
  for (const v of sampleVideos) {
    const data = {
      title: v.title,
      description: v.description,
      durationSec: v.durationSec,
      posterUrl: v.poster,
      tone: v.tone,
      provider: v.provider,
      providerId: v.providerId,
      embedUrl: v.embedUrl,
    };
    await prisma.video.upsert({ where: { id: v.id }, create: { id: v.id, ...data }, update: data });
  }

  for (const p of samplePosts) {
    const data = {
      title: p.title,
      excerpt: p.excerpt,
      coverUrl: p.cover,
      tone: p.tone,
      tags: p.tags,
      body: p.body,
      readingMinutes: p.readingMinutes,
      status: "PUBLISHED" as const,
      publishedAt: new Date(p.publishedAt),
    };
    const post = await prisma.post.upsert({
      where: { slug: p.slug },
      create: { slug: p.slug, ...data },
      update: data,
    });
    await prisma.postVideo.deleteMany({ where: { postId: post.id } });
    await prisma.postVideo.createMany({
      data: p.videoIds.map((videoId, position) => ({ postId: post.id, videoId, position })),
    });
  }

  console.log(`Seeded ${sampleVideos.length} videos and ${samplePosts.length} posts.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
