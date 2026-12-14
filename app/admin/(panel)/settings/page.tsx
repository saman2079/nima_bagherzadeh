import type { Metadata } from "next";
import { CinematicForm, ProfileForm } from "@/components/admin/ProfileForm";
import { adminGetCinematic, adminGetProfile } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "تنظیمات" };

export default async function SettingsPage() {
  await requireAdmin();
  const [profile, cinematic] = await Promise.all([adminGetProfile(), adminGetCinematic()]);
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">تنظیمات</h1>
      <ProfileForm initial={profile} />
      <h2 className="border-t border-steel/30 pt-6 text-xl font-bold">پس‌زمینه‌ی سینمایی</h2>
      <CinematicForm initial={cinematic} />
    </main>
  );
}
