"use client";

import { PortraitStage } from "@/components/site/PortraitStage";
import type { Hero } from "@/lib/site-settings";

// Photo area of the home hero: on phones the top 66 % with a bottom fade, on desktop the left 56 % (the
// text sits on the other side) with a soft vignette. The photo placement and the cone come from admin settings.
export function HeroPhoto({ hero }: { hero: Hero }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {hero.photo ? (
        <div className="absolute inset-x-0 top-0 h-[66%] [-webkit-mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)] [mask-image:linear-gradient(to_bottom,black_55%,transparent_100%)] md:inset-y-0 md:left-0 md:right-auto md:h-auto md:w-[58%] md:[-webkit-mask-image:radial-gradient(ellipse_85%_90%_at_45%_45%,black_50%,transparent_100%)] md:[mask-image:radial-gradient(ellipse_85%_90%_at_45%_45%,black_50%,transparent_100%)]">
          <PortraitStage hero={hero} className="h-full w-full" />
        </div>
      ) : null}
      <div className="hero-grain absolute -inset-[10%]" />
      <div className="absolute inset-0 bg-gradient-to-t from-bg from-35% via-bg/70 via-55% to-transparent md:bg-gradient-to-t md:from-bg md:from-10% md:via-transparent md:to-transparent" />
    </div>
  );
}
