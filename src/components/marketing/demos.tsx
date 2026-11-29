import type { ReactNode } from "react";
import { QUESTIONS, QUIZ_INDUSTRIES } from "@/lib/quiz/questions";
import { rank } from "@/lib/quiz/score";
import { PROGRAMME_LABELS } from "@/lib/calendar/types";
import { statusLabel } from "@/lib/calendar/status";
import { groupByStage } from "@/lib/tracker/derive";
import { computeStats } from "@/lib/tracker/insights";
import { STAGE_LABELS, type Stage } from "@/lib/tracker/types";
import { INDUSTRY_LABELS, LEVELS } from "@/lib/postings/types";
import { SAMPLE_POSTINGS } from "../match/sample-postings";
import { Card } from "../ui/Card";
import { Progress } from "../ui/Progress";
import { StatBar } from "../ui/StatBar";
import { Tag } from "../ui/Tag";
import { DEMO_ANSWERS, DEMO_APPLICATIONS } from "./demo-data";
import styles from "./demos.module.css";

/**
 * Read-only renders of the real tools, fed with fictional data. They use the same primitives the
 * tools use (`Card`, `Tag`, `StatBar`, `Progress`) and the tools' own pure logic (quiz scoring,
 * stage grouping, tracker stats), never their stores or their forms. Nothing in a demo can be
 * focused or read out: it is a picture of the product, so it is `aria-hidden` and `inert`, and the
 * visible caption says what it is.
 */
export const FICTIONAL = "Ejemplo con datos ficticios";

export function Demo({ children, label = FICTIONAL }: { children: ReactNode; label?: string }) {
  return (
    <div className={styles.demo}>
      <div className={styles.screen} aria-hidden="true" inert>
        {children}
      </div>
      <p className={styles.fictional}>{label}</p>
    </div>
  );
}

/** Quiz ranking: real `rank()` over fixed answers. */
export function DemoRanking() {
  const answers = QUESTIONS.map((q, i) =>
    Math.min(DEMO_ANSWERS[i % DEMO_ANSWERS.length] ?? 0, q.options.length - 1),
  );
  const ranked = rank(answers);
  return (
    <div className={styles.pane}>
      <p className={styles.label}>Industrias, de más a menos afín</p>
      <ol className={styles.rank}>
        {ranked.map((r, i) => (
          <li key={r.slug} className={styles.rankRow}>
            <span className={styles.n}>{String(i + 1).padStart(2, "0")}</span>
            <span className={styles.rankName}>
              {QUIZ_INDUSTRIES.find((q) => q.slug === r.slug)?.label}
            </span>
            <span className={styles.meter}>
              <i style={{ inlineSize: `${r.percent}%` }} data-top={i === 0 || undefined} />
            </span>
            <span className={styles.pct}>{r.percent}%</span>
          </li>
        ))}
      </ol>
      <p className={styles.note}>Un orden orientativo, no un veredicto.</p>
    </div>
  );
}

const PROFILE = [
  ["Estudios", "Grado en Economía"],
  ["Habilidades", "SQL, Python, Excel"],
  ["Idiomas", "Inglés C1, Francés B1"],
  ["Ciudad", "Madrid"],
] as const;
const REASONS = [["coincide: SQL, Python", "Madrid"], ["coincide: Valoración, Excel"]] as const;

/** Encaje result: the profile read from the fictional CV and two ranked posting cards. */
export function DemoEncaje() {
  const postings = [SAMPLE_POSTINGS[0]!, SAMPLE_POSTINGS[4]!];
  return (
    <div className={styles.encaje}>
      <div className={styles.pane}>
        <p className={styles.label}>Tu perfil, leído en tu navegador</p>
        <dl className={styles.facts}>
          {PROFILE.map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className={styles.pane}>
        <p className={styles.label}>Ofertas, ordenadas para ti</p>
        <ol className={styles.cards}>
          {postings.map((p, i) => (
            <li key={p.id}>
              <Card
                variant="posting"
                headingLevel="h4"
                eyebrow={p.company}
                title={p.title}
                meta={p.city ?? p.location ?? "Sin ubicación"}
              >
                <div className={styles.tags}>
                  <Tag tone="muted">{INDUSTRY_LABELS[p.industry]}</Tag>
                  <Tag tone="muted">{LEVELS[p.level]}</Tag>
                </div>
                <ul className={styles.reasons}>
                  {REASONS[i]!.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </Card>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

const COLUMNS: Stage[] = ["interes", "enviada", "entrevista", "oferta"];

/** Candidaturas board: real stage grouping and stats over fictional entries. */
export function DemoBoard() {
  const grouped = groupByStage(DEMO_APPLICATIONS);
  const stats = computeStats(DEMO_APPLICATIONS);
  return (
    <div className={styles.pane}>
      <StatBar
        label="Resumen"
        items={[
          { label: "Candidaturas", value: stats.total },
          { label: "En curso", value: stats.inProgress },
          {
            label: "Tasa de respuesta",
            value: stats.responseRate === null ? "–" : `${stats.responseRate}%`,
          },
        ]}
      />
      <div className={styles.board}>
        {COLUMNS.map((stage) => (
          <div key={stage} className={styles.col}>
            <p className={styles.colHead}>
              <span>{STAGE_LABELS[stage]}</span>
              <span className={styles.count}>{grouped[stage].length}</span>
            </p>
            {grouped[stage].map((a) => (
              <div key={a.id} className={styles.kcard} data-stage={stage}>
                <p className={styles.kTitle}>{a.role}</p>
                <p className={styles.kMeta}>{a.firm}</p>
                {a.next_step ? <p className={styles.kStep}>{a.next_step}</p> : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** One row of the recruiting calendar, in the state the real page shows today: no dates yet. */
export function DemoCalendarRow() {
  return (
    <div className={styles.calRow}>
      <div className={styles.calHead}>
        <p className={styles.calFirm}>Consultora Ficticia</p>
        <Tag tone="muted">{statusLabel("nodates")}</Tag>
        <Tag tone="muted">{PROGRAMME_LABELS.internship}</Tag>
      </div>
      <p className={styles.calDates}>Fechas aún no publicadas: mira la web oficial</p>
    </div>
  );
}

const ONBOARDING = [
  "Haz el diagnóstico",
  "Lee la guía de tu industria",
  "Prueba Encaje",
  "Añade tu primera candidatura",
] as const;

/** Empezar: the four-step path with the first step ticked, as the page shows it. */
export function DemoOnboarding() {
  return (
    <div className={styles.pane}>
      <Progress value={1} max={4} label="Pasos hechos" showValue />
      <ol className={styles.steps}>
        {ONBOARDING.map((title, i) => (
          <li key={title} className={styles.step} data-done={i === 0 || undefined}>
            <span className={styles.stepMark}>{i === 0 ? "✓" : i + 1}</span>
            <span>{title}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
