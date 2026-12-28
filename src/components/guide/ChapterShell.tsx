"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import {
  getServerStudyPrefsSnapshot,
  getStudyPrefsSnapshot,
  parseStudyPrefsSnapshot,
  subscribeStudyPrefs,
} from "@/lib/guide/study-store";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable || Boolean(target.closest("[contenteditable='true']"));
}

/**
 * Client layout shell around chapter and guide pages.
 * - Mirrors `path:study-prefs.v1` onto `data-focus-mode` and `data-reading-size` attributes.
 * - Supports `Alt+ArrowLeft` / `Alt+ArrowRight` chapter navigation while strictly ignoring
 *   keystrokes inside inputs, textareas, selects, contentEditable elements, or open modal dialogs.
 */
export function ChapterShell({
  className,
  prevHref,
  nextHref,
  dataArticle,
  children,
}: {
  className?: string;
  prevHref?: string;
  nextHref?: string;
  dataArticle?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const snapshot = useSyncExternalStore(
    subscribeStudyPrefs,
    getStudyPrefsSnapshot,
    getServerStudyPrefsSnapshot,
  );
  const prefs = parseStudyPrefsSnapshot(snapshot);

  useEffect(() => {
    if (!prevHref && !nextHref) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (isEditableElement(event.target)) return;
      if (document.querySelector("dialog[open]")) return;

      if (event.key === "ArrowLeft" && prevHref) {
        event.preventDefault();
        router.push(prevHref);
      } else if (event.key === "ArrowRight" && nextHref) {
        event.preventDefault();
        router.push(nextHref);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [nextHref, prevHref, router]);

  return (
    <div
      className={className}
      data-article={dataArticle ? "true" : undefined}
      data-focus-mode={prefs.focusMode ? "true" : undefined}
      data-reading-size={prefs.fontSize}
    >
      {children}
    </div>
  );
}
