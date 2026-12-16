"use client";

import { useActionState, useState } from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";
import { savePost, type FormState } from "@/app/admin/actions";
import { FileUpload } from "@/components/admin/FileUpload";
import { RichEditor } from "@/components/admin/RichEditor";
import { btnGhost, btnPrimary, input } from "@/components/admin/ui";
import type { RichDoc } from "@/lib/richtext";

export type PostFormData = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  coverUrl: string;
  tags: string;
  tone: number;
  status: "DRAFT" | "PUBLISHED";
  body: RichDoc;
  videoIds: string[];
};
export type VideoOption = { id: string; title: string };

export function PostForm({ initial, videos }: { initial: PostFormData; videos: VideoOption[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePost, {});
  const [body, setBody] = useState<RichDoc>(initial.body);
  const [ids, setIds] = useState<string[]>(initial.videoIds);
  const [cover, setCover] = useState(initial.coverUrl);

  const byId = new Map(videos.map((v) => [v.id, v]));
  const available = videos.filter((v) => !ids.includes(v.id));
  const move = (i: number, d: -1 | 1) =>
    setIds((cur) => {
      const next = [...cur];
      const j = i + d;
      if (j < 0 || j >= next.length) return cur;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <form action={action} className="space-y-6">
      {initial.id ? <input type="hidden" name="id" value={initial.id} /> : null}
      <input type="hidden" name="body" value={JSON.stringify(body)} />
      <input type="hidden" name="videoIds" value={JSON.stringify(ids)} />

      <label className="block space-y-1.5">
        <span className="text-sm text-muted">عنوان</span>
        <input name="title" defaultValue={initial.title} required className={input} />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">نامک (آدرس مقاله، انگلیسی)</span>
          <input name="slug" defaultValue={initial.slug} required dir="ltr" className={input} />
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">وضعیت</span>
          <select name="status" defaultValue={initial.status} className={input}>
            <option value="DRAFT">پیش‌نویس</option>
            <option value="PUBLISHED">منتشر شده</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm text-muted">چکیده</span>
        <textarea name="excerpt" defaultValue={initial.excerpt} rows={2} className={input} />
      </label>

      <div className="grid gap-4 md:grid-cols-2">
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">آدرس تصویر کاور (اختیاری)</span>
          <input name="coverUrl" value={cover} onChange={(e) => setCover(e.target.value)} dir="ltr" placeholder="https://…" className={input} />
          <FileUpload accept="image/jpeg,image/png,image/webp" label="آپلود کاور" onDone={setCover} />
          {cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={cover} alt="" className="mt-2 h-24 rounded-lg object-cover" />
          ) : null}
        </label>
        <label className="block space-y-1.5">
          <span className="text-sm text-muted">تگ‌ها (با ویرگول جدا کن)</span>
          <input name="tags" defaultValue={initial.tags} className={input} />
        </label>
      </div>

      <label className="block space-y-1.5">
        <span className="text-sm text-muted">رنگ پیش‌فرض کاور (۰ تا ۵)</span>
        <input name="tone" type="number" min={0} max={5} defaultValue={initial.tone} className={`${input} max-w-28`} />
      </label>

      <div className="space-y-1.5">
        <span className="text-sm text-muted">متن مقاله</span>
        <RichEditor initial={initial.body} onChange={setBody} />
      </div>

      <section className="space-y-3 rounded-xl border border-steel/30 p-4">
        <h2 className="font-semibold">سری ویدیوهای مقاله</h2>
        {ids.length === 0 ? <p className="text-sm text-muted">ویدیویی اضافه نشده است.</p> : null}
        <ol className="space-y-2">
          {ids.map((id, i) => (
            <li key={id} className="flex items-center gap-2 rounded-lg bg-surface-2 px-3 py-2">
              <span className="w-6 text-sm text-haze">{(i + 1).toLocaleString("fa-IR")}</span>
              <span className="flex-1 truncate">{byId.get(id)?.title ?? "(ویدیوی حذف‌شده)"}</span>
              <button type="button" aria-label="بالا" onClick={() => move(i, -1)} className="p-1 text-muted hover:text-text"><ArrowUp size={16} /></button>
              <button type="button" aria-label="پایین" onClick={() => move(i, 1)} className="p-1 text-muted hover:text-text"><ArrowDown size={16} /></button>
              <button type="button" aria-label="حذف" onClick={() => setIds((c) => c.filter((x) => x !== id))} className="p-1 text-red-300"><X size={16} /></button>
            </li>
          ))}
        </ol>
        {available.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {available.map((v) => (
              <button key={v.id} type="button" onClick={() => setIds((c) => [...c, v.id])} className={`${btnGhost} gap-1`}>
                <Plus size={14} /> {v.title}
              </button>
            ))}
          </div>
        ) : null}
      </section>

      {state.error ? <p role="alert" className="text-sm text-red-300">{state.error}</p> : null}
      <button type="submit" disabled={pending} className={btnPrimary}>
        {pending ? "در حال ذخیره…" : "ذخیره"}
      </button>
    </form>
  );
}
