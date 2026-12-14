import type { Metadata } from "next";
import { ProfileForm } from "@/components/admin/ProfileForm";
import { adminGetProfile } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "تنظیمات" };

export default async function SettingsPage() {
  await requireAdmin();
  const profile = await adminGetProfile();
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">تنظیمات</h1>
      <ProfileForm initial={profile} />
    </main>
  );
}
