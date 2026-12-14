import type { ReactNode } from "react";
import { CinematicLayer } from "@/components/site/CinematicLayer";
import { getCinematicVideoUrl } from "@/lib/data";
import { Footer } from "@/components/site/Footer";
import { Header } from "@/components/site/Header";

export default async function SiteLayout({ children }: { children: ReactNode }) {
  const videoUrl = await getCinematicVideoUrl();
  return (
    <>
      <CinematicLayer videoUrl={videoUrl} />
      <Header />
      <div className="flex flex-1 flex-col">{children}</div>
      <Footer />
    </>
  );
}
