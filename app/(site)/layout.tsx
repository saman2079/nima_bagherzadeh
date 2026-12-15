import type { ReactNode } from "react";
import { CinematicLayer } from "@/components/site/CinematicLayer";
import { getCinematicVideoUrl } from "@/lib/data";
import { Footer } from "@/components/site/Footer";
import { PointerLight } from "@/components/site/PointerLight";
import { HideOnWatch } from "@/components/site/HideOnWatch";
import { Header } from "@/components/site/Header";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const videoUrl = await getCinematicVideoUrl();
  return (
    <>
      <CinematicLayer videoUrl={videoUrl} />
      <PointerLight />
      <Header />
      <div className="flex flex-1 flex-col">{children}</div>
      <HideOnWatch>
        <Footer />
      </HideOnWatch>
    </>
  );
}
