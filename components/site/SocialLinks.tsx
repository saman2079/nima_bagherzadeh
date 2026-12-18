import { Mail, Phone } from "lucide-react";
import type { ReactNode } from "react";
import type { Contact } from "@/lib/site-settings";

// Simple inline brand glyphs (no extra icon package).
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const icons: Record<string, ReactNode> = {
  instagram: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  ),
  telegram: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <path d="M21 4 3 11l5.5 2L10 19l3-4 5 4z" />
      <path d="M8.5 13 21 4" />
    </svg>
  ),
  youtube: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor" />
    </svg>
  ),
  whatsapp: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <path d="M4 20l1.2-4A8 8 0 1 1 8.2 19z" />
      <path d="M9 9c0 3 3 6 6 6l1.2-1.3-2-1-1 .7c-1-.4-2-1.4-2.4-2.4l.7-1-1-2z" />
    </svg>
  ),
  aparat: (
    <svg viewBox="0 0 24 24" className="size-5" {...stroke}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="2.2" />
      <circle cx="12" cy="6.5" r="1.4" />
      <circle cx="7.3" cy="14.5" r="1.4" />
      <circle cx="16.7" cy="14.5" r="1.4" />
    </svg>
  ),
};

const labels: Record<string, string> = { instagram: "اینستاگرام", telegram: "تلگرام", youtube: "یوتیوب", whatsapp: "واتساپ", aparat: "آپارات" };

export function SocialLinks({ contact, withLabels = false, className = "" }: { contact: Contact; withLabels?: boolean; className?: string }) {
  const items: { key: string; href: string; label: string; icon: ReactNode }[] = [];
  for (const k of ["instagram", "telegram", "youtube", "aparat", "whatsapp"] as const) {
    if (contact[k]) items.push({ key: k, href: contact[k], label: labels[k], icon: icons[k] });
  }
  if (contact.phone) items.push({ key: "phone", href: `tel:${contact.phone.replace(/[^\d+]/g, "")}`, label: contact.phone, icon: <Phone className="size-5" strokeWidth={1.8} /> });
  if (contact.email) items.push({ key: "email", href: `mailto:${contact.email}`, label: contact.email, icon: <Mail className="size-5" strokeWidth={1.8} /> });
  if (items.length === 0) return null;
  return (
    <ul className={`flex flex-wrap items-center gap-3 ${className}`}>
      {items.map((i) => (
        <li key={i.key}>
          <a
            href={i.href}
            {...(i.href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}
            aria-label={labels[i.key] ?? i.label}
            title={i.label}
            dir={i.key === "phone" || i.key === "email" ? "ltr" : undefined}
            className="glass flex items-center gap-2 rounded-full px-3.5 py-2 text-sm text-muted transition hover:border-cyan/50 hover:text-cyan"
          >
            {i.icon}
            {withLabels || i.key === "phone" || i.key === "email" ? <span>{i.label}</span> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}
