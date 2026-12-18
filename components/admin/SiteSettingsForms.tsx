"use client";

import { useActionState, useState } from "react";
import { saveContact, saveContent, saveHero, type FormState } from "@/app/admin/actions";
import { FileUpload } from "@/components/admin/FileUpload";
import { btnGhost, btnPrimary, input } from "@/components/admin/ui";
import { PortraitStage } from "@/components/site/PortraitStage";
import type { Contact, Content, Hero } from "@/lib/site-settings";

function Msg({ state }: { state: FormState }) {
  return (
    <>
      {state.error ? <p role="alert" className="text-sm text-red-300">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-haze">ذخیره شد.</p> : null}
    </>
  );
}

function Field({ label, name, defaultValue, dir, placeholder, textarea }: { label: string; name: string; defaultValue: string; dir?: "ltr"; placeholder?: string; textarea?: boolean }) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-muted">{label}</span>
      {textarea ? (
        <textarea name={name} defaultValue={defaultValue} rows={4} className={input} />
      ) : (
        <input name={name} defaultValue={defaultValue} dir={dir} placeholder={placeholder} className={input} />
      )}
    </label>
  );
}

export function ContactForm({ initial }: { initial: Contact }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContact, {});
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-muted">هر کدام را که پر کنی، آیکونش پایین سایت و صفحه‌ی «درباره» نشان داده می‌شود. خالی = نمایش داده نمی‌شود.</p>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="اینستاگرام" name="instagram" defaultValue={initial.instagram} dir="ltr" placeholder="https://instagram.com/…" />
        <Field label="تلگرام" name="telegram" defaultValue={initial.telegram} dir="ltr" placeholder="https://t.me/…" />
        <Field label="یوتیوب" name="youtube" defaultValue={initial.youtube} dir="ltr" placeholder="https://youtube.com/@…" />
        <Field label="آپارات" name="aparat" defaultValue={initial.aparat} dir="ltr" placeholder="https://aparat.com/…" />
        <Field label="واتساپ (لینک wa.me)" name="whatsapp" defaultValue={initial.whatsapp} dir="ltr" placeholder="https://wa.me/98912…" />
        <Field label="شماره تماس" name="phone" defaultValue={initial.phone} dir="ltr" placeholder="0912…" />
        <Field label="ایمیل" name="email" defaultValue={initial.email} dir="ltr" placeholder="name@example.com" />
      </div>
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btnPrimary}>{pending ? "در حال ذخیره…" : "ذخیره"}</button>
    </form>
  );
}

export function HeroForm({ initial }: { initial: Hero }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveHero, {});
  const [h, setH] = useState<Hero>(initial);
  const [view, setView] = useState<"phone" | "desktop">("phone");
  const set = (patch: Partial<Hero>) => setH((x) => ({ ...x, ...patch }));
  const range = (label: string, k: "focusX" | "focusY" | "zoom" | "spread", min: number, max: number, step: number) => (
    <label className="block space-y-1">
      <span className="flex justify-between text-sm text-muted"><span>{label}</span><span dir="ltr">{h[k]}</span></span>
      <input type="range" min={min} max={max} step={step} value={h[k]} onChange={(e) => set({ [k]: Number(e.target.value) } as Partial<Hero>)} className="w-full accent-[var(--accent)]" />
    </label>
  );
  return (
    <form action={action} className="space-y-4">
      {(["photo", "focusX", "focusY", "zoom", "lightX", "lightY", "spread", "side"] as const).map((k) => (
        <input key={k} type="hidden" name={k} value={String(h[k])} />
      ))}
      <p className="text-sm text-muted">عکس شخصی صفحه‌ی اول. بعد از آپلود، <b>روی صورت در پیش‌نمایش کلیک کن</b> تا نور مخروطی دقیقاً همان‌جا بیفتد. با لغزنده‌ها هم محل و بزرگی عکس را تنظیم کن.</p>
      <input value={h.photo} onChange={(e) => set({ photo: e.target.value })} dir="ltr" placeholder="https://…/nima.jpg" className={input} />
      <FileUpload accept="image/jpeg,image/png,image/webp" label="آپلود عکس" onDone={(url) => set({ photo: url })} />
      {h.photo ? (
        <>
          <div className="flex gap-2">
            <button type="button" onClick={() => setView("phone")} className={`${btnGhost} ${view === "phone" ? "border-accent text-accent" : ""}`}>نمای گوشی</button>
            <button type="button" onClick={() => setView("desktop")} className={`${btnGhost} ${view === "desktop" ? "border-accent text-accent" : ""}`}>نمای دسکتاپ</button>
          </div>
          <div className="bg-black p-2" dir="ltr">
            <PortraitStage
              hero={h}
              mode="static"
              onPick={(x, y) => set({ lightX: Math.round(x), lightY: Math.round(y) })}
              className={`mx-auto ${view === "phone" ? "aspect-[4/5] max-w-xs" : "aspect-[11/8] max-w-xl"}`}
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {range("جابه‌جایی افقی عکس", "focusX", 0, 100, 1)}
            {range("جابه‌جایی عمودی عکس", "focusY", 0, 100, 1)}
            {range("بزرگ‌نمایی", "zoom", 1, 2.5, 0.05)}
            {range("پهنای نور", "spread", 30, 120, 1)}
          </div>
          <div className="flex gap-4 text-sm">
            <span className="text-muted">نور از گوشه‌ی:</span>
            <label className="flex items-center gap-1"><input type="radio" checked={h.side === "right"} onChange={() => set({ side: "right" })} /> بالا راست</label>
            <label className="flex items-center gap-1"><input type="radio" checked={h.side === "left"} onChange={() => set({ side: "left" })} /> بالا چپ</label>
          </div>
        </>
      ) : null}
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btnPrimary}>{pending ? "در حال ذخیره…" : "ذخیره"}</button>
    </form>
  );
}

export function ContentForm({ initial }: { initial: Content }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveContent, {});
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-muted">همه‌ی متن‌های ثابت سایت. هر فیلد را خالی بگذاری، همان بخش خالی نمایش داده می‌شود.</p>
      <Field label="نام برند (بالای سایت)" name="brandName" defaultValue={initial.brandName} />
      <h3 className="pt-2 font-semibold">صفحه‌ی اول</h3>
      <Field label="برچسب انگلیسی بالای تیتر" name="heroEyebrow" defaultValue={initial.heroEyebrow} dir="ltr" />
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="تیتر: قبل از بخش طلایی" name="heroBefore" defaultValue={initial.heroBefore} />
        <Field label="تیتر: بخش طلایی" name="heroHighlight" defaultValue={initial.heroHighlight} />
        <Field label="تیتر: بعد از بخش طلایی" name="heroAfter" defaultValue={initial.heroAfter} />
      </div>
      <Field label="زیرتیتر" name="heroSubtitle" defaultValue={initial.heroSubtitle} textarea />
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="دکمه‌ی اصلی" name="ctaPrimary" defaultValue={initial.ctaPrimary} />
        <Field label="لینک دوم" name="ctaSecondary" defaultValue={initial.ctaSecondary} />
      </div>
      <label className="flex items-center gap-2">
        <input type="checkbox" name="showSteps" defaultChecked={initial.showSteps} className="size-4 accent-[var(--accent)]" />
        <span>نوار «سه مرحله‌ی تماشا» نمایش داده شود</span>
      </label>
      {initial.steps.map((s, i) => (
        <div key={i} className="grid gap-4 md:grid-cols-2">
          <Field label={`مرحله ${i + 1}: عنوان`} name={`step${i}t`} defaultValue={s.title} />
          <Field label={`مرحله ${i + 1}: توضیح`} name={`step${i}d`} defaultValue={s.text} />
        </div>
      ))}
      <h3 className="pt-2 font-semibold">عنوان بخش‌ها</h3>
      <div className="grid gap-4 md:grid-cols-3">
        <Field label="بخش کارها (خانه)" name="featuredTitle" defaultValue={initial.featuredTitle} />
        <Field label="بخش مقالات (خانه)" name="articlesTitle" defaultValue={initial.articlesTitle} />
        <Field label="عنوان صفحه‌ی درباره" name="aboutTitle" defaultValue={initial.aboutTitle} />
      </div>
      <Field label="متن «درباره» وقتی بالا چیزی ننوشته‌ای" name="aboutFallback" defaultValue={initial.aboutFallback} textarea />
      <h3 className="pt-2 font-semibold">پایین سایت</h3>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="متن سمت راست" name="footerStart" defaultValue={initial.footerStart} />
        <Field label="متن سمت چپ" name="footerEnd" defaultValue={initial.footerEnd} />
      </div>
      <Msg state={state} />
      <button type="submit" disabled={pending} className={btnPrimary}>{pending ? "در حال ذخیره…" : "ذخیره"}</button>
    </form>
  );
}
