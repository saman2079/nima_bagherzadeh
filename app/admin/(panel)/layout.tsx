import type { Metadata } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { logout } from "@/app/admin/actions";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: "پنل مدیریت", template: "%s | پنل مدیریت" },
  robots: { index: false, follow: false },
};

const nav = [
  { href: "/admin", label: "داشبورد" },
  { href: "/admin/posts", label: "مقالات" },
  { href: "/admin/videos", label: "ویدیوها" },
  { href: "/admin/settings", label: "تنظیمات" },
];

// cookies() is request-time data, so the auth gate lives inside <Suspense> (Cache Components).
async function Gate({ children }: { children: ReactNode }) {
  await requireAdmin();
  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-steel/30 pb-4">
        <nav className="flex flex-wrap gap-5 text-sm" aria-label="منوی پنل">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="text-muted transition hover:text-text">
              {n.label}
            </Link>
          ))}
          <Link href="/" className="text-haze">مشاهده سایت</Link>
        </nav>
        <form action={logout}>
          <button type="submit" className="text-sm text-muted transition hover:text-text">خروج</button>
        </form>
      </header>
      {children}
    </>
  );
}

export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-5xl px-6 py-8">
      <Suspense fallback={<p className="text-muted">در حال بارگذاری…</p>}>
        <Gate>{children}</Gate>
      </Suspense>
    </div>
  );
}
