import Link from "next/link";
import { Reveal } from "@/components/site/Reveal";
import { PostCard } from "@/components/site/PostCard";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { HeroPhoto } from "@/components/site/HeroPhoto";
import { getPosts, getProfile, getVideos } from "@/lib/data";

export default async function HomePage() {
  const [posts, videos, profile] = await Promise.all([getPosts(), getVideos(), getProfile()]);

  return (
    <main className="pb-28 md:pb-0">
      <section className="relative isolate flex min-h-[88svh] items-end overflow-hidden">
        <div
          className="absolute inset-0 -z-20"
          style={{
            background:
              "radial-gradient(ellipse at 72% 18%, rgba(47,107,255,0.30), transparent 58%), linear-gradient(180deg, rgba(15,34,64,0.6) 0%, #050c18 85%)",
          }}
        />
        <HeroPhoto src={profile.photo} />
        <div className="mx-auto w-full max-w-6xl px-8 pb-16 pt-[50svh] md:pb-24 md:pt-28">
          <Reveal>
            <p className="flex items-center gap-3 text-[11px] tracking-[0.28em] text-cyan">
              <span className="h-px w-8 bg-cyan/60" /> FILMMAKER · CINEMATOGRAPHER
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="mt-5 text-[2.25rem] font-bold leading-[1.3] text-text md:text-7xl md:leading-[1.2]">
              داستان‌ها رو با{" "}
              <span className="bg-gradient-to-l from-accent via-[#f3d9a8] to-accent bg-clip-text text-transparent">نور و تصویر</span>
              <br className="hidden md:block" /> تعریف می‌کنم.
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-5 max-w-md text-base text-muted md:text-lg">
              نیما باقرزاده؛ فیلم‌ساز و فیلم‌بردار. فیلم‌ها، پشت‌صحنه‌ها و یادداشت‌هام اینجاست.
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-8 flex flex-wrap items-center gap-4">
            <Link href="/work" className="btn-glow rounded-full bg-accent px-8 py-3.5 font-semibold text-bg">
              تماشای کارها
            </Link>
            <Link href="/articles" className="px-2 py-3.5 text-text/90 transition hover:text-cyan">
              خواندن مقالات ←
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-6 pt-12 md:pt-16">
        <Reveal>
          <ol className="glass divide-y divide-white/[0.06] rounded-3xl md:grid md:grid-cols-3 md:divide-x md:divide-y-0 md:divide-x-reverse">
            {[
              ["۱", "یه ویدیو انتخاب کن", "از بخش کارها یا از داخل مقاله‌ها."],
              ["۲", "تو سالن سینما ببین", "وارد سالن میشی و فیلم روی پرده پخش میشه."],
              ["۳", "مقاله‌ش رو بخون", "هر ویدیو یه یادداشت کامل کنارش داره."],
            ].map(([n, t, d]) => (
              <li key={n} className="flex items-center gap-4 px-5 py-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-electric/20 text-sm font-bold text-cyan">{n}</span>
                <div>
                  <p className="text-[15px] font-semibold text-text">{t}</p>
                  <p className="text-[13px] leading-6 text-muted">{d}</p>
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      {videos.length > 0 ? (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal>
          <div className="flex items-end justify-between">
            <div><p className="text-xs tracking-[0.3em] text-cyan">FILMS</p><h2 className="mt-1 text-2xl font-bold text-text">کارهای منتخب</h2></div>
            <Link href="/work" className="text-sm text-haze hover:text-text">
              همه‌ی کارها
            </Link>
          </div>
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {videos.slice(0, 3).map((v, i) => (
            <Reveal key={v.id} delay={i * 0.08}>
              <VideoPlayer video={v} />
            </Reveal>
          ))}
        </div>
      </section>
      ) : null}

      {posts.length > 0 ? (
      <section className="mx-auto max-w-6xl px-6 pb-8">
        <Reveal>
          <div className="flex items-end justify-between">
            <div><p className="text-xs tracking-[0.3em] text-cyan">JOURNAL</p><h2 className="mt-1 text-2xl font-bold text-text">تازه‌ترین مقالات</h2></div>
            <Link href="/articles" className="text-sm text-haze hover:text-text">
              همه‌ی مقالات
            </Link>
          </div>
        </Reveal>
        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {posts.slice(0, 3).map((p, i) => (
            <Reveal key={p.slug} delay={i * 0.08}>
              <PostCard post={p} />
            </Reveal>
          ))}
        </div>
      </section>
      ) : null}
    </main>
  );
}
