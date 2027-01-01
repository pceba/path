"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import drill from "./drill.module.css";

/**
 * End screen of a gym drill: the figures of the round, a plain-text result to copy (no links with
 * tracking) and the drill's own buttons. It unmounts when a new round starts, which is what clears
 * the "copied" note.
 */
export function DrillSummary({
  testId,
  shareTestId,
  tag,
  title,
  text,
  stats,
  details,
  shareText,
  onAnnounce,
  children,
}: {
  testId: string;
  shareTestId: string;
  tag: string;
  title: string;
  text: string;
  stats: readonly (readonly [label: string, value: string | number])[];
  details?: ReactNode;
  shareText: string;
  /** Speaks through the drill's own live region. */
  onAnnounce: (message: string) => void;
  children: ReactNode;
}) {
  const [copied, setCopied] = useState<boolean | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      onAnnounce("Resultado copiado al portapapeles.");
    } catch {
      setCopied(false);
      onAnnounce("No se ha podido copiar al portapapeles.");
    }
  }

  return (
    <div className={drill.summary} data-testid={testId}>
      <div className={drill.summaryHead}>
        <Tag tone="accent" variant="mono">
          {tag}
        </Tag>
        <h3 className={drill.summaryTitle}>{title}</h3>
        <p className={drill.summaryText}>{text}</p>
      </div>

      <dl className={drill.summaryGrid}>
        {stats.map(([label, value]) => (
          <div key={label} className={drill.summaryStat}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>

      {details}

      <div className={drill.shareBox} data-testid={shareTestId}>
        <p className={drill.shareLabel}>Comparte tu resultado sin rastreo ni cookies</p>
        <p className={drill.sharePreview}>{shareText}</p>
      </div>

      <div className={drill.actions}>
        <Button onClick={copy}>Copiar resultado</Button>
        {children}
      </div>
      {copied !== null ? (
        <p className={drill.shareFeedback} role="status">
          {copied
            ? "Resultado copiado. Listo para pegar donde quieras."
            : "No hemos podido acceder al portapapeles; puedes copiar el texto de arriba manualmente."}
        </p>
      ) : null}
    </div>
  );
}
