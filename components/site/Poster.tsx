import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Gradient placeholder shown until a real poster/cover image exists.
const tones = [
  "linear-gradient(135deg, #142b43 0%, #071321 70%)",
  "linear-gradient(160deg, #426786 0%, #142b43 45%, #071321 100%)",
  "linear-gradient(120deg, #151f30 0%, #142b43 50%, #7596b5 140%)",
  "linear-gradient(200deg, rgba(214,164,93,0.28) 0%, #142b43 40%, #071321 100%)",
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
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_20%,rgba(117,150,181,0.18),transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg/70 via-transparent to-transparent" />
      {children}
    </div>
  );
}
