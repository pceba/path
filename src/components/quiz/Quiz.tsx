"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { ROUTES } from "@/components/ui/site-data";
import { withIndustry } from "@/components/industries/hub/tools";
import { useFocusOnTransition } from "@/lib/a11y/focus";
import { industryHref } from "../../../content/catalog-meta";
import { markStepDone } from "@/lib/onboarding/state";
import { QUESTIONS, QUIZ_INDUSTRIES, type QuizIndustry } from "@/lib/quiz/questions";
import { decodeAnswers, encodeAnswers, rank, reasons } from "@/lib/quiz/score";
import { formatDiagnosticShareText } from "@/lib/share/format";
import styles from "./quiz.module.css";

const HASH_KEY = "#r=";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}
const readHash = () => window.location.hash;

/** Moves the URL hash without adding history entries, and tells `useSyncExternalStore`. */
function setHash(value: string) {
  const url = window.location.pathname + window.location.search + value;
  window.history.replaceState(null, "", url);
  window.dispatchEvent(new Event("hashchange"));
}

const labelOf = (slug: QuizIndustry) => QUIZ_INDUSTRIES.find((i) => i.slug === slug)!;

export function Quiz() {
  const hash = useSyncExternalStore(subscribe, readHash, () => "");
  const shared = hash.startsWith(HASH_KEY) ? decodeAnswers(hash.slice(HASH_KEY.length)) : null;

  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<(number | null)[]>(() => QUESTIONS.map(() => null));
  const questionTitleRef = useRef<HTMLHeadingElement>(null);
  const resultTitleRef = useRef<HTMLHeadingElement>(null);

  const transitionKey = shared ? "result" : `step-${step}`;
  useFocusOnTransition(transitionKey, shared ? resultTitleRef : questionTitleRef);

  function finish(final: (number | null)[]) {
    markStepDone("diagnostico");
    setHash(HASH_KEY + encodeAnswers(final));
  }
  function restart() {
    setAnswers(QUESTIONS.map(() => null));
    setStep(0);
    setHash("");
  }

  if (shared) return <Result answers={shared} onRepeat={restart} titleRef={resultTitleRef} />;

  const question = QUESTIONS[step]!;
  const last = step === QUESTIONS.length - 1;
  const chosen = answers[step];

  return (
    <QuestionScreen
      key={step}
      step={step}
      titleRef={questionTitleRef}
      question={question}
      chosen={chosen ?? null}
      onChoose={(i) => setAnswers((cur) => cur.map((a, q) => (q === step ? i : a)))}
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      onNext={() => (last ? finish(answers) : setStep(step + 1))}
      last={last}
    />
  );
}

function QuestionScreen({
  step,
  titleRef,
  question,
  chosen,
  onChoose,
  onBack,
  onNext,
  last,
}: {
  step: number;
  titleRef: RefObject<HTMLHeadingElement | null>;
  question: (typeof QUESTIONS)[number];
  chosen: number | null;
  onChoose: (i: number) => void;
  onBack?: () => void;
  onNext: () => void;
  last: boolean;
}) {
  const total = QUESTIONS.length;
  return (
    <section className={styles.screen} aria-labelledby="q-title">
      <div className={styles.progress}>
        <p className={styles.progressText}>
          <span className={styles.bigNum}>{step + 1}</span> de {total}
        </p>
        <ol className={styles.route} aria-hidden="true">
          {QUESTIONS.map((q, i) => (
            <li
              key={q.id}
              className={styles.stop}
              data-state={i < step ? "done" : i === step ? "now" : "next"}
            />
          ))}
        </ol>
      </div>
      <form
        className={styles.question}
        onSubmit={(e) => {
          e.preventDefault();
          if (chosen !== null) onNext();
        }}
      >
        <h2 id="q-title" ref={titleRef} tabIndex={-1} className={styles.prompt}>
          {question.prompt}
        </h2>
        <div role="radiogroup" aria-labelledby="q-title" className={styles.options}>
          {question.options.map((option, i) => (
            <label key={option.label} className={styles.option}>
              <input
                type="radio"
                name={question.id}
                value={i}
                checked={chosen === i}
                onChange={() => onChoose(i)}
              />
              <span>{option.label}</span>
            </label>
          ))}
        </div>
        <div className={styles.nav}>
          {onBack ? (
            <Button variant="secondary" onClick={onBack}>
              Atrás
            </Button>
          ) : null}
          <Button type="submit" disabled={chosen === null}>
            {last ? "Ver resultado" : "Siguiente"}
          </Button>
        </div>
      </form>
    </section>
  );
}

function Result({
  answers,
  onRepeat,
  titleRef,
}: {
  answers: number[];
  onRepeat: () => void;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const ranked = rank(answers);
  const [copied, setCopied] = useState<"link" | "summary" | "fail" | null>(null);

  const topLabel = labelOf(ranked[0]!.slug).label;
  const secondLabel = labelOf(ranked[1]!.slug).label;
  const shareText = formatDiagnosticShareText({ topLabel, secondLabel });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied("link");
    } catch {
      setCopied("fail");
    }
  }

  async function copySummary() {
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied("summary");
    } catch {
      setCopied("fail");
    }
  }

  return (
    <section className={styles.result} aria-labelledby="r-title">
      <h2 id="r-title" ref={titleRef} tabIndex={-1} className={styles.prompt}>
        Tu orientación
      </h2>
      <p className={styles.caveat}>Es una orientación, no un veredicto.</p>

      <ol className={styles.ranking}>
        {ranked.map((r, i) => {
          const meta = labelOf(r.slug);
          const top = i < 2;
          return (
            <li
              key={r.slug}
              className={`${styles.rank} ${top ? styles.top : ""}`}
              data-testid="ranked"
            >
              <div className={styles.rankHead}>
                <span className={styles.rankName}>{meta.label}</span>
                {top ? <Tag tone="accent">{i === 0 ? "Más cerca" : "Segunda opción"}</Tag> : null}
              </div>
              <div className={styles.bar} aria-hidden="true">
                <div
                  className={styles.barFill}
                  style={{ inlineSize: `${Math.max(r.percent, 4)}%` }}
                />
              </div>
              {top ? (
                <>
                  <ul className={styles.why}>
                    {reasons(answers, r.slug).map((text) => (
                      <li key={text}>{text}</li>
                    ))}
                  </ul>
                  <nav
                    className={styles.topLinks}
                    aria-label={`Herramientas y recursos para ${meta.label}`}
                  >
                    <Link href={industryHref(r.slug)} className={styles.topLinkPrimary}>
                      Leer la guía de {meta.label}
                    </Link>
                    <Link
                      href={withIndustry(ROUTES.offers, meta.offersSlug)}
                      className={styles.topLink}
                    >
                      Ver ofertas
                      <span className="sr-only"> de {meta.label}</span>
                    </Link>
                    <Link href={withIndustry(ROUTES.fit, r.slug)} className={styles.topLink}>
                      Comprobar encaje
                      <span className="sr-only"> para {meta.label}</span>
                    </Link>
                    <Link href={withIndustry(ROUTES.cvBlock, r.slug)} className={styles.topLink}>
                      Guía de CV
                      <span className="sr-only"> para {meta.label}</span>
                    </Link>
                  </nav>
                </>
              ) : (
                <p className={styles.guide}>
                  <Link href={industryHref(r.slug)}>Guía de {meta.label}</Link>
                </p>
              )}
            </li>
          );
        })}
      </ol>

      <p className={styles.note}>
        Las barras muestran tendencias según tus respuestas, no una medida exacta.
      </p>

      <div className={styles.shareCard} data-testid="diagnostic-share-card">
        <div className={styles.shareHead}>
          <p className={styles.shareTitle}>Comparte tu resumen en WhatsApp o LinkedIn</p>
          <p className={styles.shareCaption}>Sin rastreo ni cookies</p>
        </div>
        <p className={styles.sharePreview}>{shareText}</p>
        <div className={styles.nav}>
          <Button variant="primary" onClick={copySummary}>
            Copiar resultado
          </Button>
          <Button variant="secondary" onClick={copyLink}>
            Copiar enlace
          </Button>
          <Button variant="secondary" onClick={onRepeat}>
            Repetir
          </Button>
        </div>
        <p role="status" className={styles.note}>
          {copied === "summary"
            ? "Resultado copiado. Listo para pegar en WhatsApp o LinkedIn."
            : copied === "link"
              ? "Enlace copiado."
              : copied === "fail"
                ? "No hemos podido copiarlo: copia el texto o la dirección de la barra del navegador."
                : ""}
        </p>
      </div>
    </section>
  );
}
