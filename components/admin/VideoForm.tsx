"use client";

import { useActionState } from "react";
import { saveVideo, type FormState } from "@/app/admin/actions";
import { btnPrimary, input } from "@/components/admin/ui";

export type VideoFormData = {
  id?: string;
  title: string;
  description: string;
  minutes: number;
  seconds: number;
  provider: "mock" | "file" | "embed";
  embedUrl: string;
  posterUrl: string;
  tone: number;
  isPublished: boolean;
};

export function VideoForm({ initial }: { initial: VideoFormData }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveVideo, {});
  return (
    <form action={action} className="space-y-5">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">عنوان</span>
        <input name="title" defaultValue={initial.title} required className={input} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">توضیح کوتاه</span>
        <textarea name="description" defaultValue={initial.description} rows={2} className={input} />
      </label>
      <div className="grid gap-4 md:grid-cols-3">
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">دقیقه</span>
          <input name="minutes" type="number" min={0} defaultValue={initial.minutes} className={input} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">ثانیه</span>
          <input name="seconds" type="number" min={0} max={59} defaultValue={initial.seconds} className={input} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">رنگ پوستر (۰ تا ۵)</span>
          <input name="tone" type="number" min={0} max={5} defaultValue={initial.tone} className={input} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">نوع منبع</span>
        <select name="provider" defaultValue={initial.provider} className={input}>
          <option value="embed">لینک پخش‌کننده (iframe، مثل آپارات/یوتیوب/ویمیو)</option>
          <option value="file">فایل مستقیم (mp4 / webm)</option>
          <option value="mock">نمونه (بدون ویدیو)</option>
        </select>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">آدرس ویدیو / embed</span>
        <input name="embedUrl" defaultValue={initial.embedUrl} dir="ltr" placeholder="https://…" className={input} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">آدرس پوستر (اختیاری)</span>
        <input name="posterUrl" defaultValue={initial.posterUrl} dir="ltr" placeholder="https://…" className={input} />
      </label>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="isPublished" defaultChecked={initial.isPublished} className="size-4 accent-[var(--accent)]" />
        <span>منتشر شده (در سایت نمایش داده شود)</span>
      </label>
      {state.error ? <p role="alert" className="text-sm text-red-300">{state.error}</p> : null}
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "در حال ذخیره…" : "ذخیره"}
      </button>
    </form>
  );
}
