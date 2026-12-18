import { cacheLife, cacheTag } from "next/cache";
import { getDb } from "@/lib/db";

// Editable site settings, all stored in the `Setting` table (key -> JSON). Parsers are pure so the
// admin panel and the public site share them; the cached getters are for Server Components.

export type Contact = {
  instagram: string;
  telegram: string;
  youtube: string;
  whatsapp: string;
  aparat: string;
  phone: string;
  email: string;
};

export type Hero = {
  photo: string;
  focusX: number; // 0-100, which part of the photo stays in view
  focusY: number;
  zoom: number; // 1-2.5
  lightX: number; // 0-100, where the cone of light lands, as % of the photo itself
  lightY: number;
  spread: number; // cone width in degrees
  side: "right" | "left"; // which top corner the light comes from
};

export type Content = {
  brandName: string;
  heroEyebrow: string;
  heroBefore: string;
  heroHighlight: string;
  heroAfter: string;
  heroSubtitle: string;
  ctaPrimary: string;
  ctaSecondary: string;
  showSteps: boolean;
  steps: { title: string; text: string }[];
  featuredTitle: string;
  articlesTitle: string;
  aboutTitle: string;
  aboutFallback: string;
  footerStart: string;
  footerEnd: string;
};

export const defaultContact: Contact = { instagram: "", telegram: "", youtube: "", whatsapp: "", aparat: "", phone: "", email: "" };

export const defaultHero: Hero = { photo: "", focusX: 50, focusY: 12, zoom: 1, lightX: 45, lightY: 40, spread: 74, side: "right" };

export const defaultContent: Content = {
  brandName: "نیما باقرزاده",
  heroEyebrow: "FILMMAKER · CINEMATOGRAPHER",
  heroBefore: "داستان‌ها رو با",
  heroHighlight: "نور و تصویر",
  heroAfter: "تعریف می‌کنم.",
  heroSubtitle: "نیما باقرزاده؛ فیلم‌ساز و فیلم‌بردار. فیلم‌ها، پشت‌صحنه‌ها و یادداشت‌هام اینجاست.",
  ctaPrimary: "تماشای کارها",
  ctaSecondary: "خواندن مقالات",
  showSteps: true,
  steps: [
    { title: "یه ویدیو انتخاب کن", text: "از بخش کارها یا از داخل مقاله‌ها." },
    { title: "تو سالن سینما ببین", text: "وارد سالن میشی و فیلم روی پرده پخش میشه." },
    { title: "مقاله‌ش رو بخون", text: "هر ویدیو یه یادداشت کامل کنارش داره." },
  ],
  featuredTitle: "کارهای منتخب",
  articlesTitle: "تازه‌ترین مقالات",
  aboutTitle: "درباره‌ی من",
  aboutFallback:
    "من نیما هستم. سال‌ها مدیریت محتوا و شبکه‌های اجتماعی کردم و حالا مسیرم رو به سمت فیلم‌سازی و فیلم‌برداری برگردوندم.\n\nعاشق نور، رنگ و روایت‌هایی‌ام که توی چند دقیقه یک حس رو منتقل می‌کنن.",
  footerStart: "© نیما باقرزاده",
  footerEnd: "فیلم‌ساز و فیلم‌بردار",
};

const str = (v: unknown, d = "") => (typeof v === "string" ? v : d);
const num = (v: unknown, d: number, min: number, max: number) =>
  typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : d;

export function parseContact(raw: unknown, legacyInstagram = ""): Contact {
  const v = (raw ?? {}) as Record<string, unknown>;
  return {
    instagram: str(v.instagram, legacyInstagram),
    telegram: str(v.telegram),
    youtube: str(v.youtube),
    whatsapp: str(v.whatsapp),
    aparat: str(v.aparat),
    phone: str(v.phone),
    email: str(v.email),
  };
}

export function parseHero(raw: unknown, legacyPhoto = ""): Hero {
  const v = (raw ?? {}) as Record<string, unknown>;
  return {
    photo: str(v.photo, legacyPhoto),
    focusX: num(v.focusX, defaultHero.focusX, 0, 100),
    focusY: num(v.focusY, defaultHero.focusY, 0, 100),
    zoom: num(v.zoom, 1, 1, 2.5),
    lightX: num(v.lightX, defaultHero.lightX, 0, 100),
    lightY: num(v.lightY, defaultHero.lightY, 0, 100),
    spread: num(v.spread, defaultHero.spread, 30, 120),
    side: v.side === "left" ? "left" : "right",
  };
}

export function parseContent(raw: unknown): Content {
  const v = (raw ?? {}) as Record<string, unknown>;
  const d = defaultContent;
  const steps = Array.isArray(v.steps)
    ? d.steps.map((s, i) => {
        const x = (v.steps as Record<string, unknown>[])[i] ?? {};
        return { title: str(x.title, s.title), text: str(x.text, s.text) };
      })
    : d.steps;
  return {
    brandName: str(v.brandName, d.brandName),
    heroEyebrow: str(v.heroEyebrow, d.heroEyebrow),
    heroBefore: str(v.heroBefore, d.heroBefore),
    heroHighlight: str(v.heroHighlight, d.heroHighlight),
    heroAfter: str(v.heroAfter, d.heroAfter),
    heroSubtitle: str(v.heroSubtitle, d.heroSubtitle),
    ctaPrimary: str(v.ctaPrimary, d.ctaPrimary),
    ctaSecondary: str(v.ctaSecondary, d.ctaSecondary),
    showSteps: typeof v.showSteps === "boolean" ? v.showSteps : true,
    steps,
    featuredTitle: str(v.featuredTitle, d.featuredTitle),
    articlesTitle: str(v.articlesTitle, d.articlesTitle),
    aboutTitle: str(v.aboutTitle, d.aboutTitle),
    aboutFallback: str(v.aboutFallback, d.aboutFallback),
    footerStart: str(v.footerStart, d.footerStart),
    footerEnd: str(v.footerEnd, d.footerEnd),
  };
}

async function readAll() {
  const rows = await getDb().setting.findMany({ where: { key: { in: ["profile", "contact", "hero", "content"] } } });
  const by = (k: string) => rows.find((r) => r.key === k)?.value;
  const profile = (by("profile") ?? {}) as { instagram?: unknown; photo?: unknown };
  return {
    contact: parseContact(by("contact"), str(profile.instagram)),
    hero: parseHero(by("hero"), str(profile.photo)),
    content: parseContent(by("content")),
  };
}

// Uncached read for the admin panel.
export const adminGetSiteSettings = readAll;

export async function getContact(): Promise<Contact> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return (await readAll()).contact;
}

export async function getHero(): Promise<Hero> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return (await readAll()).hero;
}

export async function getContent(): Promise<Content> {
  "use cache";
  cacheLife("hours");
  cacheTag("settings");
  return (await readAll()).content;
}
