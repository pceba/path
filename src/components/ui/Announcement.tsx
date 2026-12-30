"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "../icons";
import { ROUTES } from "./site-data";
import {
  ANNOUNCEMENT_ID,
  ANNOUNCEMENT_KEY,
  EARLY_SCRIPT,
  isAnnouncementSelfRoute,
  normalizePathname,
  withDismissed,
} from "./announcement-state";
import styles from "./announcement.module.css";

/**
 * Thin mono bar above the header: one announcement, one link, dismissible (`path.announcement.v1`).
 * Not sticky. It is a lighter panel than the page in both themes. Landing pages (`/`,
 * `/industrias`) show it at every width; everywhere else it is hidden under 40 rem so it never
 * pushes a tool's h1 down on a phone. Suppressed on its own destination route so it never links
 * to the page the visitor is already on. An inline script marks `<html data-announcement="off">`
 * before paint for people who dismissed it, so there is no flash and no layout shift.
 */
export function Announcement() {
  const path = usePathname();
  const [gone, setGone] = useState(false);
  const normalized = normalizePathname(path);
  if (gone || isAnnouncementSelfRoute(normalized, ROUTES.tracker)) return null;
  const landing = normalized === "/" || normalized === ROUTES.industries;

  function dismiss() {
    setGone(true);
    try {
      localStorage.setItem(
        ANNOUNCEMENT_KEY,
        withDismissed(localStorage.getItem(ANNOUNCEMENT_KEY), ANNOUNCEMENT_ID),
      );
    } catch {
      // Storage blocked: it stays dismissed until the next visit.
    }
  }

  return (
    <aside
      className={`inverse ${styles.bar}`}
      aria-label="Aviso destacado"
      data-landing={landing ? "" : undefined}
    >
      <script dangerouslySetInnerHTML={{ __html: EARLY_SCRIPT }} />
      <Link href={ROUTES.tracker} className={styles.link}>
        <span className={styles.tag}>Nuevo</span>
        <span className={styles.text}>Tracker de candidaturas</span>
        <span aria-hidden="true" className={styles.arrow}>
          →
        </span>
      </Link>
      <button type="button" className={styles.close} onClick={dismiss} aria-label="Cerrar el aviso">
        <Icon name="close" size={16} />
      </button>
    </aside>
  );
}
