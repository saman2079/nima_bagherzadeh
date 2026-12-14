import type { Metadata } from "next";
import Link from "next/link";
import { adminListPosts } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { btnPrimary } from "@/components/admin/ui";

export const metadata: Metadata = { title: "مقالات" };

export default async function PostsPage() {
  await requireAdmin();
  const posts = await adminListPosts();
  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">مقالات</h1>
        <Link href="/admin/posts/new" className={btnPrimary}>مقاله‌ی جدید</Link>
      </div>
      {posts.length === 0 ? <p className="text-muted">هنوز مقاله‌ای نیست.</p> : null}
      <ul className="divide-y divide-steel/20 rounded-2xl border border-steel/30">
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={`/admin/posts/${p.id}`} className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-card/40">
              <span className="truncate">{p.title}</span>
              <span className="flex shrink-0 items-center gap-4 text-sm text-muted">
                <span>{p._count.videos.toLocaleString("fa-IR")} ویدیو</span>
                <span className={p.status === "PUBLISHED" ? "text-haze" : "text-accent"}>
                  {p.status === "PUBLISHED" ? "منتشر شده" : "پیش‌نویس"}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
