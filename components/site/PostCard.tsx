import Link from "next/link";
import { Poster } from "@/components/site/Poster";
import { formatDate } from "@/lib/format";
import type { Post } from "@/lib/mock-data";

export function PostCard({ post }: { post: Post }) {
  return (
    <Link
      href={`/articles/${post.slug}`}
      className="group block overflow-hidden rounded-2xl border border-white/10 bg-card/60 transition hover:border-steel"
    >
      <Poster tone={post.tone} image={post.cover} alt={post.title} className="aspect-[16/9]" />
      <div className="p-5">
        <div className="flex flex-wrap gap-2">
          {post.tags.map((t) => (
            <span key={t} className="text-xs text-haze">
              {t}
            </span>
          ))}
        </div>
        <h3 className="mt-2 text-lg font-semibold text-text transition-colors group-hover:text-accent">
          {post.title}
        </h3>
        <p className="mt-2 text-sm text-muted">{post.excerpt}</p>
        <p className="mt-4 text-xs text-muted">
          {formatDate(post.publishedAt)} · {post.readingMinutes.toLocaleString("fa-IR")} دقیقه مطالعه
        </p>
      </div>
    </Link>
  );
}
