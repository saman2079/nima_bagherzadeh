import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Gradient placeholder shown until a real poster/cover image exists.
const tones = [
  "linear-gradient(135deg, #12306a 0%, #050c18 72%)",
  "linear-gradient(160deg, #2f5c8f 0%, #0f2240 45%, #050c18 100%)",
  "linear-gradient(120deg, #0d1a30 0%, #123a78 55%, #5cc8ff 150%)",
  "linear-gradient(200deg, rgba(224,176,112,0.30) 0%, #0f2240 42%, #050c18 100%)",
];

export function Poster({
  tone = 0,
  image,
  alt = "",
  className,
  children,
}: {
  tone?: number;
  image?: string | null;
  alt?: string;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ background: tones[tone % tones.length] }}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={alt} className="absolute inset-0 h-full w-full object-cover" />
      ) : null}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(92,200,255,0.22),transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/70 via-transparent to-transparent" />
      {children}
    </div>
  );
}
