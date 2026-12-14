"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { startSession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";

const schema = z.object({
  email: z.string().trim().min(3).max(200),
  password: z.string().min(1).max(200),
});

export type LoginState = { error?: string };

export async function login(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = schema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "ایمیل و رمز عبور را وارد کنید." };

  const adminEmail = process.env.ADMIN_EMAIL;
  const adminHash = process.env.ADMIN_PASSWORD_HASH;
  if (!adminEmail || !adminHash || !process.env.AUTH_SECRET) {
    return { error: "ورود هنوز تنظیم نشده است (متغیرهای محیطی ادمین)." };
  }

  const emailOk = parsed.data.email.toLowerCase() === adminEmail.trim().toLowerCase();
  const passOk = await verifyPassword(parsed.data.password, adminHash);
  if (!emailOk || !passOk) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return { error: "ایمیل یا رمز عبور درست نیست." };
  }

  if (!(await startSession(adminEmail))) return { error: "کلید نشست (AUTH_SECRET) تنظیم نشده است." };
  redirect("/admin");
}
