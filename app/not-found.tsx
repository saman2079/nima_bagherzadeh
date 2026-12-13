import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="text-sm tracking-[0.3em] text-haze">۴۰۴</p>
      <h1 className="mt-4 text-4xl font-bold text-text">صفحه پیدا نشد</h1>
      <p className="mt-3 text-muted">شاید آدرس اشتباهه یا صفحه جابه‌جا شده.</p>
      <Link href="/" className="mt-8 rounded-full bg-accent px-7 py-3 font-semibold text-bg">
        بازگشت به خانه
      </Link>
    </main>
  );
}
