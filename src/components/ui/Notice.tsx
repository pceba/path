"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { announce } from "./LiveRegion";
import styles from "./form.module.css";

/**
 * Form feedback. Announces its rendered text through the shared persistent live region
 * (`assertive` for `tone="alert"`, `polite` for `tone="status"`) on client mount and when
 * its text or tone changes, without adding a duplicate local live-region role.
 */
export function Notice({
  tone = "status",
  live = true,
  children,
}: {
  tone?: "status" | "alert";
  /** Announce via the shared live region on mount/text changes (set false for static page notices). */
  live?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const lastAnnounced = useRef<{ text: string; tone: "status" | "alert" } | null>(null);

  useEffect(() => {
    if (!live) return;
    const text = ref.current?.textContent?.replace(/\s+/g, " ").trim() ?? "";
    if (!text) return;
    if (lastAnnounced.current?.text === text && lastAnnounced.current?.tone === tone) return;
    lastAnnounced.current = { text, tone };
    announce(text, tone === "alert" ? "assertive" : "polite");
  }, [children, tone, live]);

  return (
    <p ref={ref} className={`${styles.notice} ${tone === "alert" ? styles.alert : ""}`}>
      {children}
    </p>
  );
}
