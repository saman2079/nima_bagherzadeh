"use client";

import { useActionState } from "react";
import { saveCinematic, saveProfile, type FormState } from "@/app/admin/actions";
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

export function CinematicForm({ initial }: { initial: { videoUrl: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCinematic, {});
  return (
    <form action={action} className="space-y-5">
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">
          آدرس ویدیوی کوتاه پس‌زمینه (mp4، ۱۰ تا ۲۰ ثانیه، بی‌صدا، سبک؛ خالی = فقط افکت نوری آبی)
        </span>
        <input name="videoUrl" defaultValue={initial.videoUrl} dir="ltr" placeholder="https://…/loop.mp4" className={input} />
      </label>
      {state.error ? <p role="alert" className="text-sm text-red-300">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-haze">ذخیره شد.</p> : null}
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "در حال ذخیره…" : "ذخیره"}
      </button>
    </form>
  );
}
