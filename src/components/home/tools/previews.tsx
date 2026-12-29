import type { ReactNode } from "react";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { Icon } from "@/components/icons";
import { ApplicationCard, applicationCardClass } from "@/components/tracker/ApplicationCard";
import { Tag } from "@/components/ui/Tag";
import { loadProgrammes } from "@/lib/calendar/programmes";
import { PROGRAMME_LABELS } from "@/lib/calendar/types";
import { COMPANY_REFS, companyByName, companyLogo, getCompany } from "@/lib/companies/data";
import type { Deadline } from "@/lib/tracker/insights";
import type { Application } from "@/lib/tracker/types";
import type { HomeToolId } from "./tools-data";
import styles from "./previews.module.css";

/**
 * What each tool looks like, drawn with the site's own components and data instead of screenshots:
 * a change in the tracker card, a logo or a programme shows up here in the next build. Server only.
 * The tab panel makes them `inert` and gives them a text alternative.
 */
const SHOWN = ["bcg", "santander-cib", "uria-menendez", "openai", "cinven", "glovo"];

function Companies() {
  return (
    <ul className={styles.companies}>
      {SHOWN.map((slug) => {
        const c = getCompany(slug)!;
        return (
          <li key={slug} className={styles.company}>
            <span className={styles.companyLogo}>
              <CompanyLogo name={c.name} logo={companyLogo(c)} size="fill" />
            </span>
            <span className={styles.companyText}>
              <strong>{c.name}</strong>
              <span>{c.kind}</span>
              {c.cities?.length ? (
                <span className={styles.place}>
                  <Icon name="pin" size={13} />
                  {c.cities.slice(0, 2).join(", ")}
                </span>
              ) : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const MATCHES = [
  { name: "Data science", have: 5, of: 6 },
  { name: "Inteligencia artificial", have: 4, of: 6 },
  { name: "Consultoría", have: 3, of: 5 },
  { name: "Banca de inversión", have: 2, of: 5 },
];

function Fit() {
  return (
    <div className={styles.split}>
      <div className={styles.pane}>
        <p className={styles.paneTitle}>Tus industrias</p>
        <ul className={styles.bars}>
          {MATCHES.map((m) => (
            <li key={m.name}>
              <span className={styles.barName}>
                <strong>{m.name}</strong>
                <span>
                  Ya tienes {m.have} de {m.of}
                </span>
              </span>
              <span className={styles.barTrack}>
                <span style={{ inlineSize: `${(m.have / m.of) * 100}%` }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.pane}>
        <p className={styles.paneTitle}>La oferta que más encaja</p>
        <p className={styles.offer}>Analista de datos junior</p>
        <p className={styles.muted}>Empresa de ejemplo, Barcelona</p>
        <ul className={styles.checks}>
          {[
            "Está en un sector que te interesa",
            "Pide SQL y Python",
            "Es en una de tus ciudades",
          ].map((r) => (
            <li key={r}>
              <Icon name="check" size={16} />
              {r}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function CvReview() {
  return (
    <div className={styles.split}>
      <div className={styles.sheet}>
        <p className={styles.sheetTitle}>Experiencia</p>
        <p>
          <strong>Beca de análisis</strong>, comercio en línea
        </p>
        <p>
          <mark>Ayudé con los informes de ventas del equipo.</mark>
        </p>
        <p>Preparé presentaciones para la reunión semanal.</p>
        <p className={styles.sheetTitle}>Formación</p>
        <p>Grado en ADE, tercer curso</p>
      </div>
      <div className={styles.pane}>
        <p className={styles.paneTitle}>
          Comentario <Tag tone="warning">Mejorable</Tag>
        </p>
        <p>
          Dice en qué participaste, no qué conseguiste. Falta el resultado y con qué lo hiciste.
        </p>
        <p className={styles.paneTitle}>Prueba con esto</p>
        <p className={styles.better}>
          Automaticé en Excel el informe semanal de ventas y recorté su preparación de tres horas a
          una.
        </p>
      </div>
    </div>
  );
}

const SCORES = [
  { label: "Estructura", score: 4 },
  { label: "Hipótesis", score: 3 },
  { label: "Cálculo", score: 5 },
  { label: "Conclusión", score: 2 },
];

function Practice() {
  return (
    <div className={styles.split}>
      <div className={styles.chat}>
        <p data-from="ia">
          Una cadena de gimnasios pierde margen desde hace un año. ¿Por dónde empezarías?
        </p>
        <p data-from="tu">
          Separaría ingresos y costes. Primero miraría si caen los socios o el precio medio.
        </p>
        <p data-from="ia">Bien. Los socios se mantienen. ¿Qué dato pedirías ahora?</p>
      </div>
      <div className={styles.pane}>
        <p className={styles.paneTitle}>Tu puntuación</p>
        <ul className={styles.scores}>
          {SCORES.map((s) => (
            <li key={s.label}>
              <span>{s.label}</span>
              <span className={styles.dots}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <i key={n} data-on={n <= s.score || undefined} />
                ))}
              </span>
              <strong>{s.score}/5</strong>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** Firms with a published programme and a logo, one row each. */
function Calendar() {
  const seen = new Set<string>();
  const rows = loadProgrammes()
    .programmes.flatMap((p) => {
      const company = companyByName(p.firm);
      if (!company?.logo || seen.has(company.slug)) return [];
      seen.add(company.slug);
      return [{ p, company }];
    })
    .slice(0, 5);
  return (
    <ul className={styles.rows}>
      {rows.map(({ p, company }) => (
        <li key={company.slug}>
          <CompanyLogo name={company.name} logo={companyLogo(company)} size="sm" />
          <span className={styles.rowText}>
            <strong>{company.name}</strong>
            <span>{p.status_note}</span>
          </span>
          <Tag tone="accent">{PROGRAMME_LABELS[p.programme]}</Tag>
        </li>
      ))}
    </ul>
  );
}

const OFFERS = [
  {
    title: "Prácticas en consultoría de negocio",
    company: "Consultora de ejemplo",
    place: "Madrid",
    tag: "Prácticas",
  },
  {
    title: "Analista de datos junior",
    company: "Tienda de ejemplo",
    place: "Barcelona",
    tag: "Junior",
  },
  {
    title: "Graduate en banca corporativa",
    company: "Banco de ejemplo",
    place: "Bilbao",
    tag: "Graduate",
  },
  {
    title: "Becario de producto",
    company: "Startup de ejemplo",
    place: "Valencia, remoto",
    tag: "Prácticas",
  },
];

function Offers() {
  return (
    <ul className={styles.rows}>
      {OFFERS.map((o) => (
        <li key={o.title}>
          <CompanyLogo name={o.company} logo={null} size="sm" />
          <span className={styles.rowText}>
            <strong>{o.title}</strong>
            <span>
              {o.company}, {o.place}
            </span>
          </span>
          <Tag>{o.tag}</Tag>
        </li>
      ))}
    </ul>
  );
}

type Sample = Pick<
  Application,
  "firm" | "industry" | "role" | "applied_on" | "next_step" | "next_step_on" | "url"
>;
const BOARD: { stage: string; deadline: Deadline; application: Sample }[] = [
  {
    stage: "Me interesa",
    deadline: null,
    application: {
      firm: "Uría Menéndez",
      industry: "big-law",
      role: "Prácticas de verano",
      applied_on: null,
      next_step: "Preparar la carta",
      next_step_on: "2027-01-22",
      url: null,
    },
  },
  {
    stage: "Pruebas",
    deadline: "week",
    application: {
      firm: "Bain & Company",
      industry: "consulting",
      role: "Associate Intern",
      applied_on: "2026-12-14",
      next_step: "Prueba en línea",
      next_step_on: "2027-01-12",
      url: null,
    },
  },
  {
    stage: "Entrevista",
    deadline: null,
    application: {
      firm: "Santander CIB",
      industry: "investment-banking",
      role: "Summer Internship",
      applied_on: "2026-11-30",
      next_step: "Entrevista técnica",
      next_step_on: "2027-01-26",
      url: null,
    },
  },
];

function Tracker() {
  return (
    <div className={styles.board}>
      {BOARD.map((c) => (
        <div key={c.stage} className={styles.column}>
          <p className={styles.columnTitle}>{c.stage}</p>
          <div className={applicationCardClass}>
            <ApplicationCard
              application={c.application}
              companies={COMPANY_REFS}
              deadline={c.deadline}
              headingLevel="h4"
            />
          </div>
        </div>
      ))}
    </div>
  );
}

const PREVIEWS: Record<HomeToolId, () => ReactNode> = {
  empresas: Companies,
  encaje: Fit,
  cv: CvReview,
  practica: Practice,
  calendario: Calendar,
  ofertas: Offers,
  candidaturas: Tracker,
};

export function ToolPreview({ id }: { id: HomeToolId }) {
  const Preview = PREVIEWS[id];
  return <Preview />;
}
