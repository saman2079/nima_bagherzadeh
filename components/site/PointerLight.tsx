"use client";

import { useEffect } from "react";

// Moves a soft specular highlight over any element marked with the .sheen class
// (finger on phones, pointer on desktop). Only writes two CSS variables.
export function PointerLight() {
  useEffect(() => {
    let lit: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest?.(".sheen") as HTMLElement | null;
      if (lit && lit !== el) lit.removeAttribute("data-lit");
      lit = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
      el.setAttribute("data-lit", "1");
    };
    const end = () => { lit?.removeAttribute("data-lit"); lit = null; };
    document.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerdown", move, { passive: true });
    document.addEventListener("pointerup", end, { passive: true });
    document.addEventListener("pointerleave", end);
    return () => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerdown", move);
      document.removeEventListener("pointerup", end);
      document.removeEventListener("pointerleave", end);
    };
  }, []);
  return null;
}
