import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/**
 * `/dev/encaje` is a preview for us, not a page for visitors: it exists under `next dev` and returns
 * 404 in a production build (nav Phase 1). Its spec runs against `next dev` (see
 * playwright.config.ts).
 */
export default function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
