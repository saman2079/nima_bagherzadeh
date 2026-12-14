"use client";

import { useActionState } from "react";
import { saveProfile, type FormState } from "@/app/admin/actions";
import { btnPrimary, input } from "@/components/admin/ui";

export function ProfileForm({ initial }: { initial: { bio: string; instagram: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  return (
    <form action={action} className="space-y-5">
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">متن صفحه‌ی «درباره» (پاراگراف‌ها را با یک خط خالی جدا کن)</span>
        <textarea name="bio" defaultValue={initial.bio} rows={10} className={input} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">لینک اینستاگرام</span>
        <input name="instagram" defaultValue={initial.instagram} dir="ltr" placeholder="https://instagram.com/…" className={input} />
      </label>
      {state.error ? <p role="alert" className="text-sm text-red-300">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-haze">ذخیره شد.</p> : null}
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "در حال ذخیره…" : "ذخیره"}
      </button>
    </form>
  );
}
