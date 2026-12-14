import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deletePost } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { PostForm } from "@/components/admin/PostForm";
import { btnDanger } from "@/components/admin/ui";
import { adminGetPost, adminListVideos } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { normalizeBody } from "@/lib/richtext";

export const metadata: Metadata = { title: "ویرایش مقاله" };

export default async function EditPostPage(props: PageProps<"/admin/posts/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  const [post, videos] = await Promise.all([adminGetPost(id), adminListVideos()]);
  if (!post) notFound();

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">ویرایش مقاله</h1>
      <PostForm
        videos={videos.map((v) => ({ id: v.id, title: v.title }))}
        initial={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          coverUrl: post.coverUrl ?? "",
          tags: post.tags.join("، "),
          tone: post.tone,
          status: post.status,
          body: normalizeBody(post.body),
          videoIds: post.videos.map((v) => v.videoId),
        }}
      />
      <form action={deletePost} className="border-t border-steel/30 pt-6">
        <input type="hidden" name="id" value={post.id} />
        <ConfirmButton message="این مقاله برای همیشه حذف شود؟" className={btnDanger}>حذف مقاله</ConfirmButton>
      </form>
    </main>
  );
}
