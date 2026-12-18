import type { Metadata } from "next";
import { CinematicForm, ProfileForm } from "@/components/admin/ProfileForm";
import { ContactForm, ContentForm, HeroForm } from "@/components/admin/SiteSettingsForms";
import { adminGetCinematic, adminGetProfile } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { adminGetSiteSettings } from "@/lib/site-settings";

export const metadata: Metadata = { title: "تنظیمات" };

export default async function SettingsPage() {
  await requireAdmin();
  const [profile, cinematic, site] = await Promise.all([adminGetProfile(), adminGetCinematic(), adminGetSiteSettings()]);
  const h2 = "border-t border-steel/30 pt-6 text-xl font-bold";
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-bold">تنظیمات</h1>
      <h2 className={h2}>متن‌های سایت</h2>
      <ContentForm initial={site.content} />
      <h2 className={h2}>عکس صفحه‌ی اول و نور</h2>
      <HeroForm initial={site.hero} />
      <h2 className={h2}>شبکه‌های اجتماعی و تماس</h2>
      <ContactForm initial={site.contact} />
      <h2 className={h2}>درباره‌ی من (متن بلند)</h2>
      <ProfileForm initial={profile} />
      <h2 className={h2}>پس‌زمینه‌ی سینمایی</h2>
      <CinematicForm initial={cinematic} />
    </main>
  );
}
