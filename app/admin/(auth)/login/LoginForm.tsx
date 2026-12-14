"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const field =
  "w-full rounded-xl border border-steel/40 bg-surface px-4 py-3 text-text outline-none transition focus:border-haze";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  return (
    <form action={action} className="space-y-4">
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">ایمیل</span>
        <input name="email" type="email" autoComplete="username" required dir="ltr" className={field} />
      </label>
      <label className="block space-y-1.5">
        <span className="text-sm text-muted">رمز عبور</span>
        <input name="password" type="password" autoComplete="current-password" required dir="ltr" className={field} />
      </label>
      {state.error ? <p role="alert" className="text-sm text-red-300">{state.error}</p> : null}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-accent px-4 py-3 font-medium text-bg transition hover:opacity-90 disabled:opacity-60"
      >
        {pending ? "در حال ورود…" : "ورود"}
      </button>
    </form>
  );
}
