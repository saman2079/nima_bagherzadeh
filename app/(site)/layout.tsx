import type { ReactNode } from "react";
import { CinematicLayer } from "@/components/site/CinematicLayer";
import { getCinematicVideoUrl } from "@/lib/data";
import { Footer } from "@/components/site/Footer";
import { PointerLight } from "@/components/site/PointerLight";
import { HideOnWatch } from "@/components/site/HideOnWatch";
import { getContent } from "@/lib/site-settings";
import { Header } from "@/components/site/Header";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const [videoUrl, content] = await Promise.all([getCinematicVideoUrl(), getContent()]);
  return (
    <>
      <CinematicLayer videoUrl={videoUrl} />
      <PointerLight />
      <Header brandName={content.brandName} />
      <div className="flex flex-1 flex-col">{children}</div>
      <HideOnWatch>
        <Footer />
      </HideOnWatch>
    </>
  );
}
