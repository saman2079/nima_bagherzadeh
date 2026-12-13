import Link from "next/link";
import { Reveal } from "@/components/site/Reveal";
import { PostCard } from "@/components/site/PostCard";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { getPosts, getVideos } from "@/lib/data";

export default async function HomePage() {
  const [posts, videos] = await Promise.all([getPosts(), getVideos()]);

  return (
    <main>
      <section className="relative isolate flex min-h-[85vh] items-center overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse at 70% 20%, rgba(117,150,181,0.22), transparent 55%), radial-gradient(ellipse at 20% 90%, rgba(214,164,93,0.10), transparent 50%), linear-gradient(180deg, #142b43 0%, #071321 75%)",
          }}
        />
        <div className="mx-auto w-full max-w-6xl px-6">
          <Reveal>
            <p className="text-sm tracking-[0.3em] text-haze">FILMMAKER · CINEMATOGRAPHER</p>
          </Reveal>
          <Reveal delay={0.1}>
            <h1 className="mt-6 text-5xl font-bold leading-tight text-text md:text-7xl">
              داستان‌ها رو با
              <br />
              <span className="text-accent">نور و تصویر</span> تعریف می‌کنم.
            </h1>
          </Reveal>
          <Reveal delay={0.2}>
            <p className="mt-6 max-w-xl text-lg text-muted">
              نیما باقرزاده؛ فیلم‌ساز و فیلم‌بردار. اینجا فیلم‌ها، پشت‌صحنه‌ها و یادداشت‌هام رو می‌ذارم.
            </p>
          </Reveal>
          <Reveal delay={0.3} className="mt-10 flex flex-wrap gap-4">
            <Link
              href="/work"
              className="rounded-full bg-accent px-7 py-3 font-semibold text-bg transition hover:brightness-110"
            >
              مشاهده کارها
            </Link>
            <Link
              href="/articles"
              className="rounded-full border border-white/20 px-7 py-3 text-text transition hover:border-haze"
            >
              خواندن مقالات
            </Link>
          </Reveal>
        </div>
      </section>

      {videos.length > 0 ? (
      <section className="mx-auto max-w-6xl px-6 py-20">
        <Reveal>
          <div className="flex items-end justify-between">
            <h2 className="text-2xl font-bold text-text">کارهای منتخب</h2>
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
            <h2 className="text-2xl font-bold text-text">تازه‌ترین مقالات</h2>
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
