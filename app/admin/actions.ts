"use server";

import { randomBytes } from "node:crypto";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { endSession, requireAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { docSchema, readingMinutes, safeUrl } from "@/lib/richtext";

export type FormState = { error?: string; ok?: boolean };

const optionalUrl = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    const ok = safeUrl(v);
    if (!ok) ctx.addIssue({ code: "custom", message: "آدرس معتبر نیست (باید با https:// شروع شود)." });
    return ok;
  });

function isUniqueError(e: unknown): boolean {
  return typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";
}

function firstError(e: z.ZodError): string {
  return e.issues[0]?.message ?? "ورودی‌ها معتبر نیستند.";
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

// ---------- posts ----------

const postSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "عنوان لازم است.").max(200),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "نامک فقط حروف انگلیسی کوچک، عدد و خط تیره می‌پذیرد."),
  excerpt: z.string().trim().max(400).default(""),
  coverUrl: optionalUrl,
  tags: z.string().default(""),
  tone: z.coerce.number().int().min(0).max(5).default(0),
  status: z.enum(["DRAFT", "PUBLISHED"]),
  body: z.string(),
  videoIds: z.string().default("[]"),
});

export async function savePost(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = postSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;

  let doc;
  let videoIds: string[];
  try {
    doc = docSchema.parse(JSON.parse(d.body));
    videoIds = z.array(z.string()).parse(JSON.parse(d.videoIds));
  } catch {
    return { error: "محتوای مقاله یا لیست ویدیوها معتبر نیست." };
  }
  const body = { type: "doc" as const, content: doc.content };
  const tags = d.tags.split(/[,،]/).map((t) => t.trim()).filter(Boolean).slice(0, 12);
  const db = getDb();

  try {
    const existing = d.id ? await db.post.findUnique({ where: { id: d.id } }) : null;
    if (d.id && !existing) return { error: "مقاله پیدا نشد." };

    const data = {
      slug: d.slug,
      title: d.title,
      excerpt: d.excerpt,
      coverUrl: d.coverUrl,
      tone: d.tone,
      tags,
      body: body as unknown as Prisma.InputJsonValue,
      readingMinutes: readingMinutes(body),
      status: d.status,
      publishedAt: d.status === "PUBLISHED" ? (existing?.publishedAt ?? new Date()) : (existing?.publishedAt ?? null),
    };
    const links = videoIds.map((videoId, position) => ({ videoId, position }));

    if (existing) {
      await db.post.update({
        where: { id: existing.id },
        data: { ...data, videos: { deleteMany: {}, create: links } },
      });
      updateTag(`post:${existing.slug}`);
    } else {
      await db.post.create({ data: { ...data, videos: { create: links } } });
    }
    updateTag("posts");
    updateTag(`post:${d.slug}`);
    updateTag("videos");
  } catch (e) {
    if (isUniqueError(e)) return { error: "این نامک قبلاً استفاده شده است." };
    console.error("savePost failed", e);
    return { error: "ذخیره نشد. دوباره تلاش کن." };
  }
  redirect("/admin/posts");
}

export async function deletePost(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const post = await getDb().post.findUnique({ where: { id } });
  if (post) {
    await getDb().post.delete({ where: { id } });
    updateTag("posts");
    updateTag(`post:${post.slug}`);
  }
  redirect("/admin/posts");
}

// ---------- videos ----------

const qualityListSchema = z.array(z.object({ label: z.string().trim().min(1).max(10), url: z.string().url() })).max(8);

function parseQualityList(raw: string) {
  try {
    const r = qualityListSchema.safeParse(JSON.parse(raw));
    return r.success && r.data.length > 0 ? r.data : Prisma.JsonNull;
  } catch {
    return Prisma.JsonNull;
  }
}

const videoSchema = z.object({
  id: z.string().optional(),
  title: z.string().trim().min(1, "عنوان لازم است.").max(200),
  description: z.string().trim().max(1000).default(""),
  minutes: z.coerce.number().int().min(0).max(600).default(0),
  seconds: z.coerce.number().int().min(0).max(59).default(0),
  provider: z.enum(["mock", "file", "embed"]),
  embedUrl: optionalUrl,
  posterUrl: optionalUrl,
  tone: z.coerce.number().int().min(0).max(5).default(0),
  isPublished: z.string().optional(),
  qualities: z.string().default("[]"),
});

export async function saveVideo(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();

  const parsed = videoSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  if (d.provider !== "mock" && !d.embedUrl) return { error: "برای این نوع ویدیو آدرس لازم است." };

  const data = {
    title: d.title,
    description: d.description,
    durationSec: d.minutes * 60 + d.seconds,
    provider: d.provider,
    embedUrl: d.embedUrl,
    posterUrl: d.posterUrl,
    tone: d.tone,
    isPublished: d.isPublished === "on",
    qualities: parseQualityList(d.qualities),
  };

  try {
    if (d.id) {
      await getDb().video.update({ where: { id: d.id }, data });
    } else {
      await getDb().video.create({ data: { ...data, providerId: `${d.provider}-${randomBytes(4).toString("hex")}` } });
    }
  } catch (e) {
    console.error("saveVideo failed", e);
    return { error: "ذخیره نشد. دوباره تلاش کن." };
  }
  updateTag("videos");
  updateTag("posts");
  redirect("/admin/videos");
}

export async function deleteVideo(formData: FormData) {
  await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await getDb().video.deleteMany({ where: { id } });
  updateTag("videos");
  updateTag("posts");
  redirect("/admin/videos");
}

// ---------- settings ----------

const profileSchema = z.object({ bio: z.string().trim().max(5000).default("") });

async function mergeSetting(key: string, patch: Record<string, unknown>) {
  const row = await getDb().setting.findUnique({ where: { key } });
  const value = { ...((row?.value ?? {}) as Record<string, unknown>), ...patch } as Prisma.InputJsonValue;
  await getDb().setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  updateTag("settings");
}

export async function saveProfile(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = profileSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  await mergeSetting("profile", { bio: parsed.data.bio });
  return { ok: true };
}

const contactSchema = z.object({
  instagram: optionalUrl,
  telegram: optionalUrl,
  youtube: optionalUrl,
  whatsapp: optionalUrl,
  aparat: optionalUrl,
  phone: z.string().trim().max(30).regex(/^[0-9+\-\s()۰-۹]*$/, "شماره تماس معتبر نیست."),
  email: z.string().trim().max(120).refine((v) => v === "" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v), "ایمیل معتبر نیست."),
});

export async function saveContact(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = contactSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  await mergeSetting("contact", {
    instagram: d.instagram ?? "",
    telegram: d.telegram ?? "",
    youtube: d.youtube ?? "",
    whatsapp: d.whatsapp ?? "",
    aparat: d.aparat ?? "",
    phone: d.phone,
    email: d.email,
  });
  return { ok: true };
}

const heroSchema = z.object({
  photo: optionalUrl,
  focusX: z.coerce.number().min(0).max(100),
  focusY: z.coerce.number().min(0).max(100),
  zoom: z.coerce.number().min(1).max(2.5),
  lightX: z.coerce.number().min(0).max(100),
  lightY: z.coerce.number().min(0).max(100),
  spread: z.coerce.number().min(30).max(120),
  side: z.enum(["right", "left"]),
});

export async function saveHero(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = heroSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  await mergeSetting("hero", { ...parsed.data, photo: parsed.data.photo ?? "" });
  return { ok: true };
}

const t = (max: number) => z.string().trim().max(max);
const contentSchema = z.object({
  brandName: t(60).min(1, "نام برند لازم است."),
  heroEyebrow: t(60),
  heroBefore: t(80),
  heroHighlight: t(60),
  heroAfter: t(80),
  heroSubtitle: t(300),
  ctaPrimary: t(40),
  ctaSecondary: t(40),
  showSteps: z.string().optional(),
  step0t: t(60), step0d: t(160),
  step1t: t(60), step1d: t(160),
  step2t: t(60), step2d: t(160),
  featuredTitle: t(60),
  articlesTitle: t(60),
  aboutTitle: t(60),
  aboutFallback: t(3000),
  footerStart: t(80),
  footerEnd: t(80),
});

export async function saveContent(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = contentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };
  const d = parsed.data;
  await mergeSetting("content", {
    brandName: d.brandName, heroEyebrow: d.heroEyebrow, heroBefore: d.heroBefore, heroHighlight: d.heroHighlight,
    heroAfter: d.heroAfter, heroSubtitle: d.heroSubtitle, ctaPrimary: d.ctaPrimary, ctaSecondary: d.ctaSecondary,
    showSteps: d.showSteps === "on",
    steps: [{ title: d.step0t, text: d.step0d }, { title: d.step1t, text: d.step1d }, { title: d.step2t, text: d.step2d }],
    featuredTitle: d.featuredTitle, articlesTitle: d.articlesTitle, aboutTitle: d.aboutTitle, aboutFallback: d.aboutFallback,
    footerStart: d.footerStart, footerEnd: d.footerEnd,
  });
  return { ok: true };
}

const cinematicSchema = z.object({ videoUrl: optionalUrl });

export async function saveCinematic(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();
  const parsed = cinematicSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: firstError(parsed.error) };

  const value = { videoUrl: parsed.data.videoUrl ?? "" };
  await getDb().setting.upsert({
    where: { key: "cinematic" },
    create: { key: "cinematic", value },
    update: { value },
  });
  updateTag("settings");
  return { ok: true };
}
