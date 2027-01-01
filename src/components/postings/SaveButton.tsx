"use client";

import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import type { Posting } from "@/lib/postings/types";
import styles from "./posting-controls.module.css";

/**
 * «Guardar oferta» / «Guardada». The name changes with the state (a bookmark filled in as well,
 * so it is not colour alone) and the visible word stays inside the accessible name.
 */
export function SaveButton({
  posting,
  saved,
  busy,
  short = false,
  onToggle,
}: {
  posting: Posting;
  saved: boolean;
  busy: boolean;
  /** The compact row has little room: «Guardar» instead of «Guardar oferta». */
  short?: boolean;
  onToggle: (p: Posting) => void;
}) {
  return (
    <Button variant="ghost" disabled={busy} onClick={() => onToggle(posting)}>
      <Icon name={saved ? "bookmark-filled" : "bookmark"} size={16} className={styles.bookmark} />
      {saved ? (
        "Guardada"
      ) : short ? (
        "Guardar"
      ) : (
        <span>
          Guardar<span className={styles.saveWhat}> oferta</span>
        </span>
      )}
      <span className="sr-only">
        {saved ? ". Quitar de guardadas" : short ? " oferta" : ""} ({posting.title},{" "}
        {posting.company})
      </span>
    </Button>
  );
}
