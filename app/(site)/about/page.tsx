import type { Metadata } from "next";
import { Poster } from "@/components/site/Poster";
import { Reveal } from "@/components/site/Reveal";
import { getProfile } from "@/lib/data";

export const metadata: Metadata = {
  title: "درباره",
  description: "نیما باقرزاده، فیلم‌ساز و فیلم‌بردار.",
};

export default async function AboutPage() {
  const profile = await getProfile();
  const paragraphs = profile.bio.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1fr_1.2fr] md:items-center">
      <Reveal>
        <Poster tone={1} className="reflect-sm aspect-[4/5] rounded-3xl border border-white/10 shadow-[0_30px_80px_-30px_rgba(47,107,255,0.5)]" />
      </Reveal>
      <Reveal delay={0.1}>
        <h1 className="text-4xl font-bold text-text">درباره‌ی من</h1>
        <div className="mt-6 space-y-4 text-lg text-text/90">
          {paragraphs.length > 0 ? (
            paragraphs.map((t, i) => <p key={i}>{t}</p>)
          ) : (
            <>
              <p>
                من نیما هستم. سال‌ها مدیریت محتوا و شبکه‌های اجتماعی کردم و حالا مسیرم رو به سمت فیلم‌سازی و
                فیلم‌برداری برگردوندم.
              </p>
              <p>عاشق نور، رنگ و روایت‌هایی‌ام که توی چند دقیقه یک حس رو منتقل می‌کنن.</p>
            </>
          )}
          {profile.instagram ? (
            <p>
              <a href={profile.instagram} target="_blank" rel="noopener noreferrer" className="text-haze underline underline-offset-4">
                اینستاگرام
              </a>
            </p>
          ) : null}
        </div>
      </Reveal>
    </main>
  );
}
