import { SocialLinks } from "@/components/site/SocialLinks";
import { getContact, getContent } from "@/lib/site-settings";

// Cache Components is enabled (next.config.ts): data comes from cached getters, no new Date() here.
export async function Footer() {
  const [contact, content] = await Promise.all([getContact(), getContent()]);
  return (
    <footer className="mt-24 border-t border-white/[0.06] py-10 pb-28 md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 px-6 text-sm text-muted">
        <SocialLinks contact={contact} className="justify-center" />
        <div className="flex w-full flex-col items-center justify-between gap-3 md:flex-row">
          <p>{content.footerStart}</p>
          <p>{content.footerEnd}</p>
        </div>
      </div>
    </footer>
  );
}
