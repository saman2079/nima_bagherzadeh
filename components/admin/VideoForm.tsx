"use client";

import { useActionState, useState } from "react";
import { FileUpload } from "@/components/admin/FileUpload";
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
  const [provider, setProvider] = useState(initial.provider);
  const [embedUrl, setEmbedUrl] = useState(initial.embedUrl);
  const [posterUrl, setPosterUrl] = useState(initial.posterUrl);
  const [minutes, setMinutes] = useState(initial.minutes);
  const [seconds, setSeconds] = useState(initial.seconds);

  // read the duration from the chosen file in the browser, so the admin does not type it
  const readDuration = (file: File) => {
    const url = URL.createObjectURL(file);
    const v = document.createElement("video");
    v.preload = "metadata";
    v.onloadedmetadata = () => {
      if (Number.isFinite(v.duration)) {
        setMinutes(Math.floor(v.duration / 60));
        setSeconds(Math.round(v.duration % 60) % 60);
      }
      URL.revokeObjectURL(url);
    };
    v.src = url;
  };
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
          <input name="minutes" type="number" min={0} value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className={input} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">ثانیه</span>
          <input name="seconds" type="number" min={0} max={59} value={seconds} onChange={(e) => setSeconds(Number(e.target.value))} className={input} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">رنگ پوستر (۰ تا ۵)</span>
          <input name="tone" type="number" min={0} max={5} defaultValue={initial.tone} className={input} />
        </label>
      </div>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">نوع منبع</span>
        <select name="provider" value={provider} onChange={(e) => setProvider(e.target.value as typeof provider)} className={input}>
          <option value="embed">لینک پخش‌کننده (iframe، مثل آپارات/یوتیوب/ویمیو)</option>
          <option value="file">فایل مستقیم (mp4 / webm)</option>
          <option value="mock">نمونه (بدون ویدیو)</option>
        </select>
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">آدرس ویدیو / embed</span>
        <input name="embedUrl" value={embedUrl} onChange={(e) => setEmbedUrl(e.target.value)} dir="ltr" placeholder="https://…" className={input} />
      </label>
      <FileUpload
        accept="video/mp4,video/webm"
        label="آپلود فایل ویدیو (mp4 / webm)"
        onFile={readDuration}
        onDone={(url) => { setEmbedUrl(url); setProvider("file"); }}
      />
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">آدرس پوستر (اختیاری)</span>
        <input name="posterUrl" value={posterUrl} onChange={(e) => setPosterUrl(e.target.value)} dir="ltr" placeholder="https://…" className={input} />
      </label>
      <FileUpload accept="image/jpeg,image/png,image/webp" label="آپلود تصویر پوستر" onDone={setPosterUrl} />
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
