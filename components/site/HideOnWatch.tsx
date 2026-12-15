"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

// Renders its children everywhere except inside the cinema hall (/watch/...).
export function HideOnWatch({ children }: { children: ReactNode }) {
  return usePathname().startsWith("/watch") ? null : <>{children}</>;
}
