import { notFound } from "next/navigation";
import type { ReactNode } from "react";

/**
 * `/dev/ui`, `/dev/art`, and `/dev/encaje` are previews for us, not pages for visitors: they exist
 * under `next dev` and return 404 in a production build (nav Phase 1). Their specs run against
 * `next dev` (see playwright.config.ts).
 */
export default function DevLayout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production") notFound();
  return children;
}
