import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import { PathSymbol } from "@/components/ui/PathSymbol";
import { ROUTES } from "@/components/ui/site-data";
import { getIndustry, industryHref } from "../../../content/catalog";
import { INDUSTRY_NOTES } from "./industries/notes";
import { StageQuiz } from "./StageQuiz";
import styles from "./stages.module.css";

type Stage = {
  title: string;
  text: string;
  links: readonly { href: string; label: string }[];
  figure: ReactNode;
};

/** The chapters shown on the sample guide, in reading order. */
const CHAPTERS = ["como-funciona", "el-trabajo", "perfiles", "empresas", "proceso"] as const;

/** A real guide: its photo and some of its chapters, each a link. */
function GuideCard() {
  const guide = getIndustry("consultoria")!;
  const { photo } = INDUSTRY_NOTES.consultoria;
  const chapters = CHAPTERS.flatMap((slug) => guide.sections.filter((s) => s.slug === slug));
  return (
    <div className={styles.sheet}>
      <div className={styles.cover}>
        {photo ? <Image src={photo.src} alt="" sizes="(min-width: 56rem) 40vw, 90vw" /> : null}
        <p className={styles.coverName}>{guide.title}</p>
      </div>
      <ul className={styles.chapters}>
        {chapters.map((c) => (
          <li key={c.slug}>
            <Link href={`${industryHref(guide.slug)}/${c.slug}`}>
              {c.title}
              <Icon name="arrow-right" size={16} />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

const PHASES = ["Enviada", "Pruebas", "Entrevista", "Oferta"] as const;
const APPLICATIONS = [
  { role: "Prácticas en consultoría", next: "Prueba en línea la semana que viene", phase: 1 },
  { role: "Analista de datos junior", next: "Entrevista técnica en diez días", phase: 2 },
  {
    role: "Prácticas de verano en un despacho",
    next: "Carta enviada, esperando respuesta",
    phase: 0,
  },
] as const;

/** Three invented applications, each a short route that ends at the Path star: the offer. */
function ApplicationsCard() {
  return (
    <>
      <div className={`${styles.sheet} ${styles.tracks}`}>
        <ul className={styles.trackList}>
          {APPLICATIONS.map((a) => (
            <li key={a.role}>
              <p className={styles.role}>{a.role}</p>
              <p className={styles.next}>{a.next}</p>
              <span className="sr-only">Fase: {PHASES[a.phase]}</span>
              <span className={styles.track} data-phase={a.phase} aria-hidden="true">
                {[0, 1, 2].map((n) => (
                  <i
                    key={n}
                    data-state={n < a.phase ? "done" : n === a.phase ? "now" : undefined}
                  />
                ))}
                <PathSymbol className={styles.goal} />
              </span>
            </li>
          ))}
        </ul>
        <p className={styles.phases} aria-hidden="true">
          {PHASES.map((p) => (
            <span key={p}>{p}</span>
          ))}
        </p>
      </div>
      <p className={styles.note}>Ejemplo con datos ficticios.</p>
    </>
  );
}

const STAGES: readonly Stage[] = [
  {
    title: "Entiende el sector",
    text: "Cómo es el día a día, qué perfiles entran y qué empresas hay. Escrito a mano y con sus fuentes.",
    links: [
      { href: ROUTES.industries, label: "Guías" },
      { href: ROUTES.companies, label: "Empresas" },
      { href: ROUTES.diagnostic, label: "¿Qué industria va contigo?" },
    ],
    figure: <GuideCard />,
  },
  {
    title: "Prepara las entrevistas",
    text: "Casos, preguntas y pruebas para equivocarte aquí y no el día que cuenta. Prueba con esta.",
    links: [
      { href: ROUTES.exercises, label: "Ejercicios" },
      { href: ROUTES.questionBank, label: "Banco de preguntas" },
      { href: ROUTES.practiceAi, label: "Práctica con IA" },
      { href: ROUTES.cvReview, label: "Revisar mi CV" },
    ],
    figure: <StageQuiz />,
  },
  {
    title: "Preséntate sin perderte",
    text: "Ofertas, eventos y fechas en un mismo sitio, y un tablero que te dice qué toca en cada candidatura.",
    links: [
      { href: ROUTES.offers, label: "Ofertas" },
      { href: ROUTES.events, label: "Eventos" },
      { href: ROUTES.calendar, label: "Calendario" },
      { href: ROUTES.tracker, label: "Candidaturas" },
    ],
    figure: <ApplicationsCard />,
  },
];

/**
 * "Un camino, tres etapas": understand, prepare, apply. Each stage has the links to its tools and
 * something to look at or try. `data-stop` marks where `RouteTrail` draws the route through.
 */
export function StagesSection() {
  return (
    <section className={styles.section} aria-labelledby="etapas-titulo">
      <header className={styles.head} data-trail-start>
        <h2 id="etapas-titulo" className={styles.title}>
          Un camino, tres etapas
        </h2>
        <p>Empieza por la que necesites hoy. No hace falta ir en orden.</p>
      </header>
      <ol className={styles.stages}>
        {STAGES.map((s) => (
          <li key={s.title} className={styles.stage}>
            <div className={styles.say}>
              <h3 className={styles.stageTitle}>{s.title}</h3>
              <p>{s.text}</p>
              <ul className={styles.links}>
                {s.links.map((l) => (
                  <li key={l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <span className={styles.stop} data-stop="stage" aria-hidden="true" />
            <div className={styles.figure}>{s.figure}</div>
          </li>
        ))}
      </ol>
    </section>
  );
}
