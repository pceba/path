"use client";

import Link from "next/link";
import { guideBySlug, type IndustryOption } from "@/lib/cv-review/industries";
import { LEVEL_LABELS, type Level, type Review } from "@/lib/cv-review/review";
import { SECTION_LABELS } from "@/lib/cv-review/sections";
import { Button } from "@/components/ui/Button";
import { Tag, type TagTone } from "@/components/ui/Tag";
import { toast } from "@/components/ui/Toast";
import styles from "./cv-review.module.css";

const LEVEL_TONE: Record<Level, TagTone> = {
  good: "success",
  improve: "warning",
  missing: "danger",
};

async function copyRewriteToClipboard(suggestion: string): Promise<void> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    toast("Tu navegador no permite copiar automáticamente. Selecciona el texto manualmente.");
    return;
  }
  try {
    await navigator.clipboard.writeText(suggestion);
    toast("Sugerencia copiada al portapapeles");
  } catch {
    toast("No se ha podido copiar al portapapeles. Selecciona el texto manualmente.");
  }
}

/** The review as one card per section: a level (always with its words), the why, concrete fixes. */
export function ReviewResult({
  review,
  industry,
  headingId,
}: {
  review: Review;
  industry: IndustryOption;
  headingId: string;
}) {
  return (
    <div className={styles.result}>
      {review.summary ? <p className={styles.summary}>{review.summary}</p> : null}
      {review.jobMatch &&
      (review.jobMatch.matchedRequirements.length > 0 ||
        review.jobMatch.missingKeywords.length > 0) ? (
        <section className={styles.jobMatch} aria-labelledby={`${headingId}-job-match`}>
          <h3 id={`${headingId}-job-match`} className={styles.nextTitle}>
            Ajuste a la oferta
          </h3>
          <p className={styles.muted}>
            Comparación orientativa entre tu CV y la oferta pegada, sin puntuación numérica.
          </p>
          <div className={styles.jobMatchGrid}>
            {review.jobMatch.matchedRequirements.length > 0 ? (
              <div className={styles.jobMatchGroup}>
                <div className={styles.jobMatchHead}>
                  <h4 className={styles.jobMatchSub}>Requisitos cubiertos</h4>
                  <Tag tone="success">En tu CV</Tag>
                </div>
                <ul className={styles.jobMatchList}>
                  {review.jobMatch.matchedRequirements.map((req) => (
                    <li key={req}>{req}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            {review.jobMatch.missingKeywords.length > 0 ? (
              <div className={styles.jobMatchGroup}>
                <div className={styles.jobMatchHead}>
                  <h4 className={styles.jobMatchSub}>Palabras clave faltantes</h4>
                  <Tag tone="warning">Por reforzar</Tag>
                </div>
                <ul className={styles.keywordTags}>
                  {review.jobMatch.missingKeywords.map((kw) => (
                    <li key={kw} className={styles.keywordTag}>
                      {kw}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
      {review.nextSteps.length ? (
        <div className={styles.next}>
          <h3 className={styles.nextTitle}>Qué hacer ahora</h3>
          <ol className={styles.nextList}>
            {review.nextSteps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      ) : null}
      <ul className={styles.cards} aria-labelledby={headingId}>
        {review.sections.map((s) => {
          const guide = guideBySlug(industry, s.guide);
          return (
            <li key={s.id} className={styles.card}>
              <div className={styles.cardHead}>
                <h3 className={styles.cardTitle}>{SECTION_LABELS[s.id]}</h3>
                {s.level ? <Tag tone={LEVEL_TONE[s.level]}>{LEVEL_LABELS[s.level]}</Tag> : null}
              </div>
              {s.comment ? <p className={styles.cardText}>{s.comment}</p> : null}
              {s.fixes.length ? (
                <ul className={styles.fixes}>
                  {s.fixes.map((f) => (
                    <li key={f}>{f}</li>
                  ))}
                </ul>
              ) : null}
              {s.rewrites?.length ? (
                <div className={styles.rewrites}>
                  <h4 className={styles.rewritesTitle}>Antes y después</h4>
                  <ul className={styles.rewriteList}>
                    {s.rewrites.map((rw, idx) => (
                      <li key={`${rw.before}-${idx}`} className={styles.rewriteItem}>
                        <div className={styles.rewriteGrid}>
                          <div className={styles.rewriteBefore}>
                            <p className={styles.rewriteBeforeLabel}>Antes</p>
                            <p className={styles.rewriteText}>{rw.before}</p>
                          </div>
                          <div className={styles.rewriteAfter}>
                            <p className={styles.rewriteAfterLabel}>Después</p>
                            <p className={styles.rewriteTextStrong}>{rw.after}</p>
                          </div>
                        </div>
                        <div className={styles.rewriteFooter}>
                          <p className={styles.rewriteWhy}>
                            <strong>Por qué mejora:</strong> {rw.why}
                          </p>
                          <Button
                            variant="secondary"
                            aria-label={`Copiar sugerencia ${idx + 1} de ${SECTION_LABELS[s.id]}`}
                            onClick={() => void copyRewriteToClipboard(rw.after)}
                          >
                            Copiar sugerencia
                          </Button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              {guide ? (
                <p className={styles.guideLink}>
                  <Link href={guide.href}>Ver en la guía: {guide.title}</Link>
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className={styles.muted}>
        Lo escribe una IA a partir de tu CV: puede equivocarse y no conoce los procesos reales de
        ninguna firma. Úsalo como pista, no como veredicto.
        {industry.live
          ? null
          : ` La guía de ${industry.title} está en preparación, así que el criterio es general.`}
      </p>
    </div>
  );
}
