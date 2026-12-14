import type { Metadata } from "next";
import { randomBytes } from "node:crypto";
import { PostForm } from "@/components/admin/PostForm";
import { adminListVideos } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { emptyDoc } from "@/lib/richtext";

export const metadata: Metadata = { title: "مقاله‌ی جدید" };

export default async function NewPostPage() {
  await requireAdmin();
  const videos = await adminListVideos();
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">مقاله‌ی جدید</h1>
      <PostForm
        videos={videos.map((v) => ({ id: v.id, title: v.title }))}
        initial={{
          title: "",
          slug: `post-${randomBytes(3).toString("hex")}`,
          excerpt: "",
          coverUrl: "",
          tags: "",
          tone: 0,
          status: "DRAFT",
          body: emptyDoc,
          videoIds: [],
        }}
      />
    </main>
  );
}
