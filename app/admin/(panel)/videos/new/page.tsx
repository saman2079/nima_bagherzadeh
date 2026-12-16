import type { Metadata } from "next";
import { VideoForm } from "@/components/admin/VideoForm";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "ویدیوی جدید" };

export default async function NewVideoPage() {
  await requireAdmin();
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">ویدیوی جدید</h1>
      <VideoForm
        initial={{ title: "", description: "", minutes: 0, seconds: 0, provider: "embed", embedUrl: "", posterUrl: "", tone: 0, isPublished: true, qualities: [] }}
      />
    </main>
  );
}
