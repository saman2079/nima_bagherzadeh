import type { ReactNode } from "react";

// Re-mounted on every navigation: a short fade/rise so pages feel connected.
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-in flex flex-1 flex-col">{children}</div>;
}
