import Link from "next/link";
import { Tag, type TagTone } from "@/components/ui/Tag";
import { STAGE_LABELS, type Stage } from "@/lib/tracker/types";
import styles from "./tracked-status.module.css";

const STAGE_TONE: Record<Stage, TagTone> = {
  interes: "accent",
  enviada: "accent",
  pruebas: "warning",
  entrevista: "warning",
  oferta: "success",
  descartada: "muted",
};

/**
 * Shared tracked-status indicator replacing «Añadir a candidaturas» once an opportunity is already
 * in the user's tracker. Displays the current Spanish `tú` stage label from `STAGE_LABELS` and a
 * secondary link to `/candidaturas`.
 */
export function TrackedStatus({
  stage,
  compact = false,
  contextLabel,
}: {
  stage: Stage;
  /** Compact list rows use a shorter link label while keeping the full accessible name. */
  compact?: boolean;
  /** Optional item label appended inside `sr-only` so multiple links on a page stay distinct. */
  contextLabel?: string;
}) {
  const stageLabel = STAGE_LABELS[stage];
  return (
    <span className={styles.root} data-testid="tracked-status">
      <Tag tone={STAGE_TONE[stage]}>En candidaturas: {stageLabel}</Tag>
      <Link href="/candidaturas" className={styles.link}>
        {compact ? (
          <>
            Ver
            <span className="sr-only">
              {" "}
              en candidaturas{contextLabel ? ` (${contextLabel})` : ""}
            </span>
          </>
        ) : (
          <>
            Ver candidaturas
            {contextLabel ? <span className="sr-only"> ({contextLabel})</span> : null}
          </>
        )}
      </Link>
    </span>
  );
}
