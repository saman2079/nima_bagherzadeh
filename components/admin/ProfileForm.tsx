"use client";

import { useActionState, useState } from "react";
import { FileUpload } from "@/components/admin/FileUpload";
import { saveCinematic, saveProfile, type FormState } from "@/app/admin/actions";
import { btnPrimary, input } from "@/components/admin/ui";

export function ProfileForm({ initial }: { initial: { bio: string; instagram: string; photo: string } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, {});
  const [photo, setPhoto] = useState(initial.photo);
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
      <div className="space-y-2">
        <span className="text-sm text-muted">عکس شخصی صفحه‌ی اول (پرتره، ترجیحاً عمودی و تیره؛ با افکت چراغ پروژکتور نشان داده می‌شود)</span>
        <input name="photo" value={photo} onChange={(e) => setPhoto(e.target.value)} dir="ltr" placeholder="https://…/nima.jpg" className={input} />
        <FileUpload accept="image/jpeg,image/png,image/webp" label="آپلود عکس" onDone={setPhoto} />
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={photo} alt="" className="h-40 rounded-xl object-cover" />
        ) : null}
      </div>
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
