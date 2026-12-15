// Cache Components is enabled (next.config.ts): never read new Date(), Date.now()
// or Math.random() in a Server Component during prerender. Keep the footer static.
export function Footer() {
  return (
    <footer className="mt-24 border-t border-white/[0.06] py-10 pb-28 md:pb-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 text-sm text-muted md:flex-row">
        <p>© نیما باقرزاده</p>
        <p>فیلم‌ساز و فیلم‌بردار</p>
      </div>
    </footer>
  );
}
