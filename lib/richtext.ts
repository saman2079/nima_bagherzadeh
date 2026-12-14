import { z } from "zod";

// Tiptap/ProseMirror JSON document. Stored in Post.body. Legacy phase-2 rows hold string[] (paragraphs).

export type RichMark = { type: string; attrs?: Record<string, unknown> };
export type RichNode = {
  type: string;
  attrs?: Record<string, unknown>;
  content?: RichNode[];
  marks?: RichMark[];
  text?: string;
};
export type RichDoc = { type: "doc"; content: RichNode[] };

const nodeSchema: z.ZodType<RichNode> = z.lazy(() =>
  z.object({
    type: z.string(),
    attrs: z.record(z.string(), z.unknown()).optional(),
    content: z.array(nodeSchema).optional(),
    marks: z.array(z.object({ type: z.string(), attrs: z.record(z.string(), z.unknown()).optional() })).optional(),
    text: z.string().optional(),
  }),
);
export const docSchema = z.object({ type: z.literal("doc"), content: z.array(nodeSchema).default([]) });

export const emptyDoc: RichDoc = { type: "doc", content: [] };

export function normalizeBody(value: unknown): RichDoc {
  if (Array.isArray(value)) {
    const paras = z.array(z.string()).safeParse(value);
    if (!paras.success) return emptyDoc;
    return {
      type: "doc",
      content: paras.data.map((t) => ({ type: "paragraph", content: t ? [{ type: "text", text: t }] : [] })),
    };
  }
  const parsed = docSchema.safeParse(value);
  return parsed.success ? { type: "doc", content: parsed.data.content } : emptyDoc;
}

export function plainText(node: RichNode | RichDoc): string {
  if ("text" in node && node.text) return node.text;
  return (node.content ?? []).map((n) => plainText(n)).join(" ");
}

export function readingMinutes(doc: RichDoc): number {
  const words = plainText(doc).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

/** Only http(s), mailto and relative links/images are allowed. */
export function safeUrl(url: unknown): string | null {
  if (typeof url !== "string") return null;
  const u = url.trim();
  if (u.startsWith("/") && !u.startsWith("//")) return u;
  return /^(https?:|mailto:)/i.test(u) ? u : null;
}
