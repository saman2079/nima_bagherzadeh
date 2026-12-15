import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Poster } from "@/components/site/Poster";
import { RichText } from "@/components/site/RichText";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { formatDate } from "@/lib/format";
import { getPost, getPosts, getVideosForPost } from "@/lib/data";

export async function generateStaticParams() {
  const posts = await getPosts();
  // Cache Components needs at least one param to validate the route at build time.
  // With an empty database we return a placeholder; the page then renders notFound().
  return posts.length > 0 ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "__placeholder" }];
}

export async function generateMetadata(props: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const post = await getPost(slug);
  if (!post) return {};
  return { title: post.title, description: post.excerpt };
}

export default async function ArticlePage(props: PageProps<"/articles/[slug]">) {
  const { slug } = await props.params;
  const post = await getPost(slug);
  if (!post) notFound();

  const videos = await getVideosForPost(post);

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-16">
      <Link href="/articles" className="mb-6 inline-flex items-center gap-1 text-sm text-muted transition hover:text-cyan">→ همه‌ی مقالات</Link>
      <header>
        <div className="flex flex-wrap gap-3">
          {post.tags.map((t) => (
            <span key={t} className="text-sm text-haze">
              {t}
            </span>
          ))}
        </div>
        <h1 className="mt-4 text-3xl font-bold leading-snug text-text md:text-5xl">{post.title}</h1>
        <p className="mt-4 text-sm text-muted">
          {formatDate(post.publishedAt)} · {post.readingMinutes.toLocaleString("fa-IR")} دقیقه مطالعه
        </p>
      </header>

      <Poster tone={post.tone} image={post.cover} alt={post.title} className="mt-10 aspect-[16/9] rounded-2xl" />

      <article className="mt-10 text-lg text-text/90">
        <RichText doc={post.body} />
      </article>

      {videos.length > 0 ? (
        <section className="mt-16" aria-labelledby="series-title">
          <h2 id="series-title" className="text-2xl font-bold text-text">
            ویدیوهای این مقاله
          </h2>
          <div className="mt-6 space-y-8">
            {videos.map((v, i) => (
              <div key={v.id}>
                <p className="mb-3 text-sm text-haze">
                  قسمت {(i + 1).toLocaleString("fa-IR")} از {videos.length.toLocaleString("fa-IR")}
                </p>
                <VideoPlayer video={v} postSlug={post.slug} />
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
