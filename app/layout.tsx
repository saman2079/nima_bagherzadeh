import type { Metadata } from "next";
import { Vazirmatn } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  display: "swap",
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  ? process.env.NEXT_PUBLIC_SITE_URL
  : process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "http://localhost:3000";

// Main typeface: TRY Vesterbro (supports Persian and Latin). Vazirmatn stays as the fallback for any missing glyph.
const vesterbro = localFont({
  variable: "--font-vesterbro",
  display: "swap",
  src: [
    { path: "./fonts/TRYVesterbro-Light.ttf", weight: "300", style: "normal" },
    { path: "./fonts/TRYVesterbro-Regular.ttf", weight: "400", style: "normal" },
    { path: "./fonts/TRYVesterbro-Medium.ttf", weight: "500", style: "normal" },
    { path: "./fonts/TRYVesterbro-Bold.ttf", weight: "700", style: "normal" },
    { path: "./fonts/TRYVesterbro-ExtraBold.ttf", weight: "800", style: "normal" },
    { path: "./fonts/TRYVesterbro-Poster.ttf", weight: "900", style: "normal" },
  ],
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  openGraph: { type: "website", locale: "fa_IR", siteName: "نیما باقرزاده" },
  alternates: { types: { "application/rss+xml": "/feed.xml" } },
  title: {
    default: "نیما باقرزاده | فیلم‌ساز و فیلم‌بردار",
    template: "%s | نیما باقرزاده",
  },
  description: "وب‌سایت شخصی نیما باقرزاده؛ فیلم، مقاله و پشت‌صحنه.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fa" dir="rtl" className={`${vesterbro.variable} ${vazirmatn.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
