import { getPosts } from "@/lib/data";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// RSS 2.0 feed of the latest articles.
export async function GET() {
  const posts = await getPosts();
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
  const items = posts
    .slice(0, 30)
    .map(
      (p) =>
        `<item><title>${esc(p.title)}</title><link>${base}/articles/${p.slug}</link><guid>${base}/articles/${p.slug}</guid><pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate><description>${esc(p.excerpt)}</description></item>`,
    )
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>نیما باقرزاده</title><link>${base}</link><description>فیلم، مقاله و پشت‌صحنه</description><language>fa</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "s-maxage=3600" } });
}
