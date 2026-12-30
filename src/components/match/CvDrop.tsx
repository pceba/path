"use client";

import { useState, type DragEvent } from "react";
import styles from "./encaje.module.css";

/**
 * Spanish file picker for the CV: a real `<label>` over a visually hidden native input (so the
 * keyboard, the screen reader and the OS dialog all keep working), plus drag and drop onto the
 * same box. The file is handed to `onFile`; nothing is read or sent from here.
 */
export function CvDrop({
  id,
  accept,
  fileName,
  inputRef,
  disabled,
  onFile,
}: {
  id: string;
  accept: string;
  /** Name of the last file read, shown so the person sees what was taken. */
  fileName: string | null;
  inputRef: React.Ref<HTMLInputElement>;
  disabled?: boolean;
  onFile: (file: File | undefined) => void;
}) {
  const [dragging, setDragging] = useState(false);

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    if (!disabled) onFile(e.dataTransfer.files[0]);
  }

  return (
    <div
      className={`${styles.drop} ${dragging ? styles.dragging : ""}`}
      onDragEnter={(e) => {
        e.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragging(false);
      }}
      onDrop={onDrop}
    >
      <input
        id={id}
        ref={inputRef}
        type="file"
        accept={accept}
        disabled={disabled}
        className={styles.fileInput}
        aria-describedby={`${id}-hint`}
        onChange={(e) => onFile(e.target.files?.[0])}
      />
      <label htmlFor={id} className={styles.dropLabel}>
        <span className={styles.dropTitle}>Archivo PDF, DOCX o TXT</span>
        <span className={styles.pick} aria-hidden="true">
          Elegir archivo
        </span>
      </label>
      <p id={`${id}-hint`} className={styles.dropHint}>
        {dragging ? "Suelta el archivo aquí." : "O suéltalo aquí. Máximo 5 MB."}
        {fileName && !dragging ? (
          <>
            {" "}
            Último archivo: <strong>{fileName}</strong>.
          </>
        ) : null}
      </p>
    </div>
  );
}
