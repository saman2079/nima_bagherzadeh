import type { Metadata } from "next";
import { Reveal } from "@/components/site/Reveal";
import { VideoPlayer } from "@/components/video/VideoPlayer";
import { getVideos } from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "کارها",
  description: "فیلم‌های کوتاه، پشت‌صحنه‌ها و ویدیوهای آموزشی.",
};

export default async function WorkPage() {
  const videos = await getVideos();
  return (
    <main className="mx-auto w-full max-w-6xl px-6 py-16">
      <Reveal>
        <h1 className="text-4xl font-bold text-text">کارها</h1>
        <p className="mt-3 text-muted">فیلم‌های کوتاه، پشت‌صحنه‌ها و ویدیوهای آموزشی.</p>
      </Reveal>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {videos.map((v, i) => (
          <Reveal key={v.id} delay={i * 0.06}>
            <VideoPlayer video={v} />
          </Reveal>
        ))}
      </div>
    </main>
  );
}
