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
  qualities: { label: string; url: string }[];
};

export function VideoForm({ initial }: { initial: VideoFormData }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveVideo, {});
  const [provider, setProvider] = useState(initial.provider);
  const [embedUrl, setEmbedUrl] = useState(initial.embedUrl);
  const [posterUrl, setPosterUrl] = useState(initial.posterUrl);
  const [minutes, setMinutes] = useState(initial.minutes);
  const [seconds, setSeconds] = useState(initial.seconds);
  const [quals, setQuals] = useState(initial.qualities);
  const setQ = (i: number, patch: Partial<{ label: string; url: string }>) =>
    setQuals((q) => q.map((x, k) => (k === i ? { ...x, ...patch } : x)));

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
      <div className="space-y-3 rounded-xl border border-steel/30 p-4">
        <p className="text-sm text-muted">
          کیفیت‌های دیگر همین فیلم (اختیاری). فایل بالا «اصلی» حساب می‌شود؛ اگر نسخه‌های سبک‌تر (مثلاً 480p و 720p) هم آپلود کنی، بیننده می‌تواند کیفیت را عوض کند و حالت «خودکار» بر اساس نت و صفحه یکی را انتخاب می‌کند.
        </p>
        <input type="hidden" name="qualities" value={JSON.stringify(quals.filter((q) => q.url))} />
        {quals.map((q, i) => (
          <div key={i} className="space-y-2 rounded-lg bg-white/[0.03] p-3">
            <div className="flex gap-2">
              <select value={q.label} onChange={(e) => setQ(i, { label: e.target.value })} className={input} dir="ltr">
                {["360p", "480p", "720p", "1080p", "2K", "4K"].map((l) => <option key={l}>{l}</option>)}
              </select>
              <input value={q.url} onChange={(e) => setQ(i, { url: e.target.value })} dir="ltr" placeholder="https://…" className={input} />
              <button type="button" onClick={() => setQuals((x) => x.filter((_, k) => k !== i))} className="px-2 text-red-300">حذف</button>
            </div>
            <FileUpload accept="video/mp4,video/webm" label={`آپلود نسخه ${q.label}`} onDone={(url) => setQ(i, { url })} />
          </div>
        ))}
        {quals.length < 6 ? (
          <button type="button" onClick={() => setQuals((x) => [...x, { label: "720p", url: "" }])} className="text-sm text-haze hover:text-text">
            + افزودن کیفیت
          </button>
        ) : null}
      </div>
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
