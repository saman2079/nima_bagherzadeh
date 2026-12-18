"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clapperboard, FileText, House, User } from "lucide-react";
import { cn } from "@/lib/utils";

const links = [
  { href: "/", label: "خانه", icon: House },
  { href: "/articles", label: "مقالات", icon: FileText },
  { href: "/work", label: "کارها", icon: Clapperboard },
  { href: "/about", label: "درباره", icon: User },
];

export function Header({ brandName }: { brandName: string }) {
  const pathname = usePathname();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  // the cinema hall is full-screen: no navigation chrome there
  const inHall = pathname.startsWith("/watch");

  if (inHall) return null; // the hall is a full-screen room: no site chrome

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-white/[0.06] bg-bg">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <Link href="/" className="flex items-center gap-2 font-bold tracking-wide text-text">
            <span className="size-2 rounded-full bg-cyan shadow-[0_0_12px_3px_rgba(92,200,255,0.7)]" />
            {brandName}
          </Link>
          <nav className="hidden gap-8 md:flex" aria-label="منوی اصلی">
            {links.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                className={cn("text-sm transition-colors hover:text-text", isActive(l.href) ? "text-accent" : "text-muted")}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>

      {/* phone: floating app-style tab bar, detached from the bottom edge */}
      {inHall ? null : (
        <nav
          aria-label="منوی موبایل"
          className="glass fixed inset-x-4 bottom-4 z-40 mx-auto max-w-sm rounded-full bg-surface/90 px-2 py-1.5 md:hidden"
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          <ul className="flex items-center justify-between">
            {links.map((l) => {
              const active = isActive(l.href);
              const Icon = l.icon;
              return (
                <li key={l.href} className="flex-1">
                  <Link
                    href={l.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-col items-center gap-0.5 rounded-full py-1.5 text-[11px] transition-colors",
                      active ? "text-text" : "text-muted",
                    )}
                  >
                    <Icon className={cn("size-5 transition-all", active && "scale-110 text-cyan drop-shadow-[0_0_8px_rgba(92,200,255,0.8)]")} strokeWidth={active ? 2.4 : 1.8} />
                    {l.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </>
  );
}
