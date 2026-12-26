"use client";

import { Button, toast } from "@/components/ui";
import styles from "./guide.module.css";

/**
 * "Copiar enlace": copies the current page address and says so with a toast.
 * `button` (default) renders a secondary pill button (hubs, prep guides); `quiet` renders a
 * low-emphasis inline control for compact chapter headers.
 */
export function CopyLink({ variant = "button" }: { variant?: "button" | "quiet" }) {
  const onCopy = () => {
    // The address without any #fragment from the table of contents.
    const url = window.location.href.split("#")[0] ?? window.location.href;
    navigator.clipboard
      .writeText(url)
      .then(() => toast("Enlace copiado"))
      .catch(() => toast("No se pudo copiar el enlace"));
  };

  const icon = (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={variant === "quiet" ? styles.copyQuietIcon : styles.copyIcon}
    >
      <path
        d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1-1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );

  if (variant === "quiet") {
    return (
      <button type="button" className={styles.copyQuiet} onClick={onCopy}>
        {icon}
        <span>Copiar enlace</span>
      </button>
    );
  }

  return (
    <Button variant="secondary" onClick={onCopy}>
      {icon}
      Copiar enlace
    </Button>
  );
}
