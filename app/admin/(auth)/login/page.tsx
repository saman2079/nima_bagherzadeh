import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "ورود به پنل", robots: { index: false, follow: false } };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-6 rounded-2xl border border-steel/30 bg-card/60 p-8 shadow-2xl shadow-black/30">
        <h1 className="text-xl font-semibold">ورود به پنل مدیریت</h1>
        <LoginForm />
      </div>
    </main>
  );
}
