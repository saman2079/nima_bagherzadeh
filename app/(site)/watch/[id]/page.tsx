import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CinemaTheater } from "@/components/video/CinemaTheater";
import { getVideo, getVideos } from "@/lib/data";

export async function generateStaticParams() {
  const videos = await getVideos();
  return videos.length > 0 ? videos.map((v) => ({ id: v.id })) : [{ id: "__placeholder" }];
}

export async function generateMetadata(props: PageProps<"/watch/[id]">): Promise<Metadata> {
  const { id } = await props.params;
  const video = await getVideo(id);
  return video ? { title: video.title, description: video.description } : {};
}

export default async function WatchPage(props: PageProps<"/watch/[id]">) {
  const { id } = await props.params;
  const video = await getVideo(id);
  if (!video) notFound();
  return <CinemaTheater video={video} />;
}
