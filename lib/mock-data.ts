// MOCK DATA (phase 1). Replaced by Prisma queries in phase 2.
// Keep the async getters: the DB version will keep the same signatures.

export type VideoProvider = "mock" | "bunny" | "cloudflare" | "mux" | "arvan";

export type Video = {
  id: string;
  title: string;
  description: string;
  durationSec: number;
  poster: string | null;
  tone: number; // gradient placeholder variant while there is no poster
  provider: VideoProvider;
  providerId: string;
  embedUrl: string | null;
};

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  tone: number;
  tags: string[];
  publishedAt: string;
  readingMinutes: number;
  body: string[];
  videoIds: string[]; // ordered series
};

const videos: Video[] = [
  {
    id: "v1",
    title: "ساعت آبی؛ فیلم کوتاه",
    description: "یک فیلم کوتاه درباره‌ی لحظه‌های بین غروب و شب.",
    durationSec: 252,
    poster: null,
    tone: 1,
    provider: "mock",
    providerId: "mock-1",
    embedUrl: null,
  },
  {
    id: "v2",
    title: "پشت‌صحنه‌ی یک روز فیلم‌برداری",
    description: "از چیدن نور تا اولین کلاکت.",
    durationSec: 176,
    poster: null,
    tone: 0,
    provider: "mock",
    providerId: "mock-2",
    embedUrl: null,
  },
  {
    id: "v3",
    title: "نورپردازی با یک چراغ",
    description: "آموزش کوتاه: یک منبع نور، سه حالت متفاوت.",
    durationSec: 128,
    poster: null,
    tone: 2,
    provider: "mock",
    providerId: "mock-3",
    embedUrl: null,
  },
  {
    id: "v4",
    title: "رنگ‌بندی سینمایی در ۵ دقیقه",
    description: "از تصویر خام تا حال‌وهوای ساعت آبی.",
    durationSec: 300,
    poster: null,
    tone: 3,
    provider: "mock",
    providerId: "mock-4",
    embedUrl: null,
  },
];

const posts: Post[] = [
  {
    slug: "from-instagram-to-film",
    title: "از مدیریت اینستاگرام تا فیلم‌سازی",
    excerpt: "چرا تصمیم گرفتم مسیرم رو عوض کنم و اولین قدم‌ها چی بودن.",
    cover: null,
    tone: 1,
    tags: ["مسیر شغلی", "فیلم‌سازی"],
    publishedAt: "2026-12-01",
    readingMinutes: 4,
    body: [
      "سال‌ها محتوای دیگران رو مدیریت کردم؛ از ایده تا انتشار. یاد گرفتم یک تصویر خوب چطور توجه می‌گیره، ولی همیشه حس می‌کردم داستان خودم رو نمی‌گم.",
      "تصمیم گرفتم از جایی شروع کنم که بیشتر از همه دوستش دارم: دوربین، نور و روایت. این نوشته، یادداشت‌های اولین ماه‌های این مسیره.",
      "در ادامه چند ویدیوی کوتاه هم گذاشتم که پشت‌صحنه‌ی همین قدم‌های اول رو نشون می‌ده.",
    ],
    videoIds: ["v2", "v1"],
  },
  {
    slug: "one-light-three-moods",
    title: "یک چراغ، سه حالت",
    excerpt: "با کمترین تجهیزات چطور فضا بسازیم.",
    cover: null,
    tone: 2,
    tags: ["نورپردازی", "آموزش"],
    publishedAt: "2026-11-20",
    readingMinutes: 6,
    body: [
      "نورپردازی یعنی تصمیم گرفتن درباره‌ی اینکه چی دیده بشه و چی تو سایه بمونه.",
      "با یک منبع نور ساده می‌شه سه حالت کاملاً متفاوت ساخت: نرم، سخت و نیمه‌سایه. ویدیوهای زیر هر کدوم رو نشون می‌دن.",
    ],
    videoIds: ["v3"],
  },
  {
    slug: "cinematic-blue-hour-grade",
    title: "حال‌وهوای ساعت آبی در رنگ‌بندی",
    excerpt: "سایه‌های آبی، هایلایت‌های ملایم و یک ته‌رنگ طلایی.",
    cover: null,
    tone: 3,
    tags: ["رنگ‌بندی", "آموزش"],
    publishedAt: "2026-11-05",
    readingMinutes: 5,
    body: [
      "ساعت آبی، فاصله‌ی کوتاه بعد از غروبه که آسمان هنوز روشنه ولی دنیا خنک و آروم شده.",
      "برای ساختن این حس تو رنگ‌بندی، سایه‌ها رو به سمت آبی عمیق می‌بریم و کمی گرمای طلایی تو هایلایت‌ها نگه می‌داریم.",
    ],
    videoIds: ["v4"],
  },
];

export async function getPosts(): Promise<Post[]> {
  return [...posts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

export async function getPost(slug: string): Promise<Post | null> {
  return posts.find((p) => p.slug === slug) ?? null;
}

export async function getVideos(): Promise<Video[]> {
  return videos;
}

export async function getVideosForPost(post: Post): Promise<Video[]> {
  return post.videoIds
    .map((id) => videos.find((v) => v.id === id))
    .filter((v): v is Video => Boolean(v));
}
