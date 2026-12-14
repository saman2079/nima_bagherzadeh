import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { btnGhost, btnPrimary } from "@/components/admin/ui";

export default async function Dashboard() {
  await requireAdmin();
  const db = getDb();
  const [published, drafts, videos] = await Promise.all([
    db.post.count({ where: { status: "PUBLISHED" } }),
    db.post.count({ where: { status: "DRAFT" } }),
    db.video.count(),
  ]);
  const stats = [
    { label: "مقاله‌ی منتشرشده", value: published },
    { label: "پیش‌نویس", value: drafts },
    { label: "ویدیو", value: videos },
  ];
  return (
    <main className="space-y-8">
      <h1 className="text-2xl font-bold">داشبورد</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <div key={s.label} className="rounded-2xl border border-steel/30 bg-card/50 p-5">
            <p className="text-3xl font-bold text-accent">{s.value.toLocaleString("fa-IR")}</p>
            <p className="mt-1 text-sm text-muted">{s.label}</p>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <Link href="/admin/posts/new" className={btnPrimary}>مقاله‌ی جدید</Link>
        <Link href="/admin/videos/new" className={btnGhost}>ویدیوی جدید</Link>
      </div>
    </main>
  );
}
