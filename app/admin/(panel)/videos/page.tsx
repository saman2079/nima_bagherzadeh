import type { Metadata } from "next";
import Link from "next/link";
import { adminListVideos } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { btnPrimary } from "@/components/admin/ui";
import { formatDuration } from "@/lib/format";

export const metadata: Metadata = { title: "ویدیوها" };

export default async function VideosPage() {
  await requireAdmin();
  const videos = await adminListVideos();
  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">ویدیوها</h1>
        <Link href="/admin/videos/new" className={btnPrimary}>ویدیوی جدید</Link>
      </div>
      {videos.length === 0 ? <p className="text-muted">هنوز ویدیویی نیست.</p> : null}
      <ul className="divide-y divide-steel/20 rounded-2xl border border-steel/30">
        {videos.map((v) => (
          <li key={v.id}>
            <Link href={`/admin/videos/${v.id}`} className="flex items-center justify-between gap-4 px-5 py-4 transition hover:bg-card/40">
              <span className="truncate">{v.title}</span>
              <span className="flex shrink-0 items-center gap-4 text-sm text-muted">
                <span>{formatDuration(v.durationSec)}</span>
                <span>{v._count.posts.toLocaleString("fa-IR")} مقاله</span>
                <span className={v.isPublished ? "text-haze" : "text-accent"}>{v.isPublished ? "منتشر شده" : "مخفی"}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
