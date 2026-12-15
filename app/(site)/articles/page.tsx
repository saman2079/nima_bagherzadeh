import type { Metadata } from "next";
import { PostCard } from "@/components/site/PostCard";
import { Reveal } from "@/components/site/Reveal";
import { getPosts } from "@/lib/data";

export const metadata: Metadata = {
  title: "مقالات",
  description: "یادداشت‌ها و آموزش‌های فیلم‌سازی، نورپردازی و رنگ‌بندی.",
};

export default async function ArticlesPage() {
  const posts = await getPosts();
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16">
      <Reveal>
        <p className="text-xs tracking-[0.3em] text-cyan">JOURNAL</p>
        <h1 className="mt-2 text-4xl font-bold text-text">مقالات</h1>
        <p className="mt-3 text-muted">یادداشت‌ها، آموزش‌ها و پشت‌صحنه‌ها.</p>
      </Reveal>
      {posts.length === 0 ? (
        <p className="mt-16 text-center text-muted">هنوز مقاله‌ای منتشر نشده؛ به‌زودی.</p>
      ) : null}
      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {posts.map((p, i) => (
          <Reveal key={p.slug} delay={i * 0.06}>
            <PostCard post={p} />
          </Reveal>
        ))}
      </div>
    </main>
  );
}
