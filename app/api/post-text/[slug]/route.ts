import { NextResponse } from "next/server";
import { getPost } from "@/lib/data";
import { plainText } from "@/lib/richtext";

// Plain text of a published article, used for the end credits in the cinema hall.
export async function GET(_req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const post = await getPost(slug);
  if (!post) return NextResponse.json({ error: "not found" }, { status: 404 });
  const paragraphs = post.body.content.map((n) => plainText(n).trim()).filter(Boolean);
  return NextResponse.json({ slug: post.slug, title: post.title, paragraphs });
}
