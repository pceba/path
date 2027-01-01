import type { ReactNode } from "react";
import { Tag } from "./Tag";
import styles from "./sources.module.css";

export type Source = { title: string; url: string; publisher?: string; accessed?: string };

/** Inline superscript pointing at a numbered source, e.g. <Cite n={1} />. */
export function Cite({ n }: { n: number }) {
  return (
    <sup className={styles.cite}>
      <a href={`#fuente-${n}`} aria-label={`Fuente ${n}`}>
        [{n}]
      </a>
    </sup>
  );
}

const ISO_DAY_RE = /^(\d{4}-\d{2}-\d{2})/;

function isoDay(iso: string | undefined): string | null {
  if (!iso) return null;
  const match = ISO_DAY_RE.exec(iso);
  return match ? (match[1] ?? null) : null;
}

/** Value of `reviewer` in `content/` while no professional has signed the page. */
const NO_REVIEWER = "pendiente";

/** Maps internal editorial role slugs to plain Spanish display labels. */
const REVIEWER_ROLE_LABELS: Record<string, string> = {
  founder: "el equipo fundador",
};

export function formatReviewerLabel(reviewer: string): string {
  const trimmed = reviewer.trim();
  return REVIEWER_ROLE_LABELS[trimmed.toLowerCase()] ?? trimmed;
}

/**
 * "Revisado por X el DD/MM/AAAA" badge; dates are ISO strings from front matter. Without a named
 * reviewer it says what did happen (the sources were read that day) and what is still missing,
 * never "reviewed" with a tick.
 */
export function ReviewedBy({
  reviewer,
  reviewedAt,
  nextReview,
  today = new Date().toISOString().slice(0, 10),
}: {
  reviewer: string;
  reviewedAt: string;
  nextReview?: string;
  /** UTC ISO date (`YYYY-MM-DD`) used to detect whether `nextReview` is overdue. */
  today?: string;
}): ReactNode {
  const nextDay = isoDay(nextReview);
  const currentDay = isoDay(today);
  const overdue = Boolean(nextDay && currentDay && nextDay < currentDay);
  const pending = reviewer.trim().toLowerCase() === NO_REVIEWER;
  const reviewerLabel = formatReviewerLabel(reviewer);

  return (
    <p className={styles.reviewed}>
      <span aria-hidden="true" className={styles.seal} data-pending={pending || undefined}>
        {pending ? null : "✓"}
      </span>
      <span>
        {pending ? (
          <>Fuentes leídas el </>
        ) : (
          <>
            Revisado por <strong>{reviewerLabel}</strong> el{" "}
          </>
        )}
        <time dateTime={reviewedAt}>{formatDate(reviewedAt)}</time>
        {pending ? ". Falta la revisión de un profesional del sector" : null}
        {nextReview ? (
          <>
            {" "}
            (próxima revisión <time dateTime={nextReview}>{formatDate(nextReview)}</time>)
          </>
        ) : null}
      </span>
      {overdue ? (
        <span role="status">
          <Tag tone="warning">Pendiente de revisión</Tag>
        </span>
      ) : null}
    </p>
  );
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];

/** Deterministic es-ES date (no Intl, so server and client always agree). */
export function formatDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
}
