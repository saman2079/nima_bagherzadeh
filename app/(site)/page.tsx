import Link from "next/link";
import { Reveal } from "@/components/site/Reveal";
import { PostCard } from "@/components/site/PostCard";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { HeroPhoto } from "@/components/site/HeroPhoto";
import { getPosts, getProfile, getVideos } from "@/lib/data";

export default async function HomePage() {
  const [posts, videos, profile] = await Promise.all([getPosts(), getVideos(), getProfile()]);

  return (
    <main>
      <section className="streak relative isolate flex min-h-[88vh] items-center overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse at 72% 18%, rgba(47,107,255,0.35), transparent 58%), radial-gradient(ellipse at 12% 92%, rgba(92,200,255,0.14), transparent 55%), linear-gradient(180deg, rgba(15,34,64,0.7) 0%, #050c18 80%)",
          }}
        />
        <HeroPhoto src={profile.photo} />
        <div className="mx-auto w-full max-w-6xl px-6 pb-24 pt-10">
          <Reveal>
            <p className="flex items-center gap-3 text-xs tracking-[0.35em] text-cyan">
              <span className="h-px w-10 bg-cyan/60" /> FILMMAKER · CINEMATOGRAPHER
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="mt-6 text-5xl font-bold leading-tight text-text md:text-7xl">
              داستان‌ها رو با
              <br />
              <span className="bg-gradient-to-l from-accent via-[#f3d9a8] to-accent bg-clip-text text-transparent">نور و تصویر</span> تعریف می‌کنم.
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-xl text-lg text-muted">
              نیما باقرزاده؛ فیلم‌ساز و فیلم‌بردار. فیلم‌ها، پشت‌صحنه‌ها و یادداشت‌هام اینجاست.
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-8 flex flex-wrap gap-4">
            <Link href="/work" className="btn-glow rounded-full bg-accent px-8 py-3.5 font-semibold text-bg">
              تماشای کارها
            </Link>
            <Link href="/articles" className="glass rounded-full px-8 py-3.5 text-text transition hover:border-haze/60">
              خواندن مقالات
            </Link>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-6 pb-4">
        <Reveal>
          <ol className="grid gap-3 md:grid-cols-3">
            {[
              ["۱", "یه ویدیو انتخاب کن", "از بخش کارها یا از داخل مقاله‌ها."],
              ["۲", "تو سالن سینما ببین", "وارد سالن میشی و فیلم روی پرده پخش میشه."],
              ["۳", "مقاله‌ش رو بخون", "هر ویدیو یه یادداشت کامل کنارش داره."],
            ].map(([n, t, d]) => (
              <li key={n} className="glass sheen flex items-start gap-4 rounded-2xl p-4">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-electric/20 font-bold text-cyan">{n}</span>
                <div>
                  <p className="font-semibold text-text">{t}</p>
                  <p className="text-sm text-muted">{d}</p>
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
