"use client";

import { ViewTransition, type ReactNode } from "react";

/**
 * Soft cross-fade for route changes (View Transitions API through React's `<ViewTransition>`).
 * Where the browser has no support, or under reduced motion, navigation is just instant.
 * Mounted once around the page content; named pairs (industry card to guide hero) morph on top.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return <ViewTransition default="page-fade">{children}</ViewTransition>;
}
