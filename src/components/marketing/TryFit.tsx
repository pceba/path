"use client";

import Link from "next/link";
import { useState } from "react";
import type { Industry } from "@/lib/generated/Industry";
import type { Profile } from "@/lib/generated/Profile";
import type { Ranked } from "@/lib/generated/Ranked";
import { INDUSTRY_LABELS, LEVELS } from "@/lib/postings/types";
import { SAMPLE_POSTINGS } from "../match/sample-postings";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { Chip } from "../ui/Chip";
import { Notice } from "../ui/Form";
import { Tag } from "../ui/Tag";
import { DEMO_CV, DEMO_INDUSTRIES } from "./demo-data";
import styles from "./try-fit.module.css";

type Phase = "idle" | "loading" | "done" | "error";

/** Re-ranking with the engine already loaded: the dynamic import resolves from its cache. */
async function rankFor(draft: Profile, industry: Industry): Promise<Ranked[]> {
  const { rankPostings } = await import("@/components/match/engine");
  return rankPostings({ ...draft, industries: [industry] }, SAMPLE_POSTINGS);
}

/**
 * "Prueba Encaje aquí": the real Encaje engine on a fictional CV, in the page. The Rust engine
 * (WebAssembly) is NOT part of the home: it is fetched by the dynamic `import()` inside the click
 * handler, so a visit that never clicks never downloads or compiles it. Nothing is uploaded and
 * nothing is stored; the CV is the text in this component.
 */
export function TryFit() {
  const [industry, setIndustry] = useState<Industry>("consulting");
  const [phase, setPhase] = useState<Phase>("idle");
  const [draft, setDraft] = useState<Profile | null>(null);
  const [ranked, setRanked] = useState<Ranked[]>([]);

  async function analyse() {
    setPhase("loading");
    try {
      // The first (and only) place the engine is requested on the home: after a click.
      const { parseCv } = await import("@/components/match/engine");
      const parsed = await parseCv(new TextEncoder().encode(DEMO_CV), "txt");
      setDraft(parsed);
      setRanked(await rankFor(parsed, industry));
      setPhase("done");
    } catch {
      setPhase("error");
    }
  }

  async function pick(next: Industry) {
    setIndustry(next);
    if (!draft) return;
    try {
      setRanked(await rankFor(draft, next));
    } catch {
      setPhase("error");
    }
  }

  const found = draft ? [...draft.skills, ...draft.languages, ...draft.locations] : [];

  return (
    <div className={styles.try}>
      <div className={styles.input}>
        <p className={styles.label}>CV ficticio</p>
        {/* A focusable scroll box so keyboard users can read the whole text. */}
        <pre className={styles.cv} tabIndex={0} aria-label="Texto del CV ficticio">
          {DEMO_CV}
        </pre>
        <div role="group" aria-label="Industria con la que comparar" className={styles.chips}>
          {DEMO_INDUSTRIES.map((i) => (
            <Chip key={i.value} pressed={industry === i.value} onClick={() => void pick(i.value)}>
              {i.label}
            </Chip>
          ))}
        </div>
        <div className={styles.actions}>
          {/* aria-disabled, not disabled: a disabled button drops keyboard focus to <body> while the
              engine loads, and the user would lose their place before the result is announced. */}
          <Button
            onClick={() => phase !== "loading" && void analyse()}
            aria-disabled={phase === "loading" || undefined}
          >
            {phase === "done" ? "Analizar otra vez" : "Analizar este CV"}
          </Button>
          <p className={styles.privacy}>
            Se analiza en tu navegador. No se sube ni se guarda nada.
          </p>
        </div>
      </div>

      <div className={styles.output}>
        <p role="status" className={styles.sr}>
          {phase === "done"
            ? `Análisis hecho: ${Math.min(ranked.length, 3)} ofertas de ejemplo ordenadas para ${labelOf(industry)}.`
            : ""}
        </p>
        {phase === "idle" ? (
          <p className={styles.empty}>
            Pulsa «Analizar este CV» y verás qué detecta Encaje y cómo ordena unas ofertas de
            ejemplo para la industria que elijas.
          </p>
        ) : null}
        {phase === "loading" ? <Notice>Cargando el motor de Encaje…</Notice> : null}
        {phase === "error" ? (
          <Notice tone="alert">
            No hemos podido cargar el motor de Encaje. Prueba en{" "}
            <Link href="/encaje">la página de Encaje</Link>.
          </Notice>
        ) : null}
        {phase === "done" && draft ? (
          <div className={styles.result}>
            <p className={styles.label}>Lo que detecta</p>
            <ul className={styles.tags}>
              {[...draft.education.slice(0, 1), ...found].map((f) => (
                <li key={f}>
                  <Tag tone="muted">{f}</Tag>
                </li>
              ))}
            </ul>
            <p className={styles.label}>Ofertas de ejemplo, ordenadas para {labelOf(industry)}</p>
            <ol className={styles.cards}>
              {ranked.slice(0, 3).map((r) => {
                const p = SAMPLE_POSTINGS[r.index];
                if (!p) return null;
                return (
                  <li key={p.id}>
                    <Card
                      variant="posting"
                      headingLevel="h3"
                      eyebrow={p.company}
                      title={p.title}
                      meta={p.city ?? p.location ?? "Sin ubicación"}
                    >
                      <div className={styles.tags}>
                        <Tag tone="muted">{INDUSTRY_LABELS[p.industry]}</Tag>
                        <Tag tone="muted">{LEVELS[p.level]}</Tag>
                      </div>
                      {r.reasons.length ? (
                        <ul className={styles.reasons} aria-label="Por qué aparece aquí">
                          {r.reasons.map((reason) => (
                            <li key={reason}>{reason}</li>
                          ))}
                        </ul>
                      ) : null}
                    </Card>
                  </li>
                );
              })}
            </ol>
            <p className={styles.note}>
              Un orden orientativo, no un veredicto. Ofertas y empresas de ejemplo; con tu CV y las
              ofertas reales, <Link href="/encaje">abre Encaje</Link>.
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}

const labelOf = (industry: Industry) =>
  DEMO_INDUSTRIES.find((i) => i.value === industry)?.label ?? industry;
