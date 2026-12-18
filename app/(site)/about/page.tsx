import type { Metadata } from "next";
import { Poster } from "@/components/site/Poster";
import { Reveal } from "@/components/site/Reveal";
import { SocialLinks } from "@/components/site/SocialLinks";
import { getProfile } from "@/lib/data";
import { getContact, getContent, getHero } from "@/lib/site-settings";

export const metadata: Metadata = {
  title: "درباره",
  description: "نیما باقرزاده، فیلم‌ساز و فیلم‌بردار.",
};

export default async function AboutPage() {
  const [profile, contact, content, hero] = await Promise.all([getProfile(), getContact(), getContent(), getHero()]);
  const text = profile.bio.trim() ? profile.bio : content.aboutFallback;
  const paragraphs = text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1fr_1.2fr] md:items-center">
      <Reveal>
        <Poster tone={1} image={hero.photo || null} className="reflect-sm aspect-[4/5] rounded-3xl border border-white/10 shadow-[0_30px_80px_-30px_rgba(47,107,255,0.5)]" />
      </Reveal>
      <Reveal delay={0.1}>
        <h1 className="text-4xl font-bold text-text">{content.aboutTitle}</h1>
        <div className="mt-6 space-y-4 text-lg text-text/90">
          {paragraphs.map((t, i) => <p key={i}>{t}</p>)}
        </div>
        <SocialLinks contact={contact} withLabels className="mt-8" />
      </Reveal>
    </main>
  );
}
