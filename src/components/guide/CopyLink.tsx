"use client";

import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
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
    <Icon
      name="link"
      size={16}
      className={variant === "quiet" ? styles.copyQuietIcon : styles.copyIcon}
    />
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
