import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { deleteVideo } from "@/app/admin/actions";
import { ConfirmButton } from "@/components/admin/ConfirmButton";
import { VideoForm } from "@/components/admin/VideoForm";
import { btnDanger } from "@/components/admin/ui";
import { parseQualities } from "@/lib/data";
import { adminGetVideo } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "ویرایش ویدیو" };

export default async function EditVideoPage(props: PageProps<"/admin/videos/[id]">) {
  await requireAdmin();
  const { id } = await props.params;
  const v = await adminGetVideo(id);
  if (!v) notFound();
  const provider = v.provider === "file" || v.provider === "embed" ? v.provider : "mock";

  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">ویرایش ویدیو</h1>
      <VideoForm
        initial={{
          id: v.id,
          title: v.title,
          description: v.description,
          minutes: Math.floor(v.durationSec / 60),
          seconds: v.durationSec % 60,
          provider,
          embedUrl: v.embedUrl ?? "",
          posterUrl: v.posterUrl ?? "",
          tone: v.tone,
          isPublished: v.isPublished,
          qualities: parseQualities(v.qualities),
        }}
      />
      <form action={deleteVideo} className="border-t border-steel/30 pt-6">
        <input type="hidden" name="id" value={v.id} />
        <ConfirmButton message="این ویدیو حذف شود؟ از مقاله‌هایی که در آن‌ها هست هم برداشته می‌شود." className={btnDanger}>
          حذف ویدیو
        </ConfirmButton>
      </form>
    </main>
  );
}
