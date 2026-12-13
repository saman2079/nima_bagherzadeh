import type { Metadata } from "next";
import { Poster } from "@/components/site/Poster";
import { Reveal } from "@/components/site/Reveal";

export const metadata: Metadata = {
  title: "درباره",
  description: "نیما باقرزاده، فیلم‌ساز و فیلم‌بردار.",
};

export default function AboutPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl gap-12 px-6 py-16 md:grid-cols-[1fr_1.2fr] md:items-center">
      <Reveal>
        <Poster tone={1} className="aspect-[4/5] rounded-2xl border border-white/10" />
      </Reveal>
      <Reveal delay={0.1}>
        <h1 className="text-4xl font-bold text-text">درباره‌ی من</h1>
        <div className="mt-6 space-y-4 text-lg text-text/90">
          <p>
            من نیما هستم. سال‌ها مدیریت محتوا و شبکه‌های اجتماعی کردم و حالا مسیرم رو به سمت فیلم‌سازی و
            فیلم‌برداری برگردوندم.
          </p>
          <p>عاشق نور، رنگ و روایت‌هایی‌ام که توی چند دقیقه یک حس رو منتقل می‌کنن.</p>
          <p className="text-sm text-muted">(متن نهایی این صفحه بعداً از پنل مدیریت قابل ویرایش می‌شود.)</p>
        </div>
      </Reveal>
    </main>
  );
}
