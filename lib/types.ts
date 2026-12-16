// Shapes used by pages and components. They mirror the Prisma models (lib/data.ts maps rows to these).
import type { RichDoc } from "@/lib/richtext";

export type Video = {
  id: string;
  title: string;
  description: string;
  durationSec: number;
  poster: string | null;
  tone: number; // gradient placeholder variant while there is no poster
  provider: string;
  providerId: string;
  embedUrl: string | null;
  qualities?: { label: string; url: string }[];
};

export type Post = {
  slug: string;
  title: string;
  excerpt: string;
  cover: string | null;
  tone: number;
  tags: string[];
  publishedAt: string; // ISO string
  readingMinutes: number;
  body: RichDoc; // Tiptap JSON document
  videoIds: string[]; // ordered series
};
