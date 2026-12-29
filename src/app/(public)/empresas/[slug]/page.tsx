import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CompanyCard } from "@/components/companies/CompanyCard";
import { CompanyLogo } from "@/components/companies/CompanyLogo";
import { TrackCompany } from "@/components/companies/TrackCompany";
import { ErrorReportLink } from "@/components/guide/ErrorReportLink";
import { Icon, type IconName } from "@/components/icons";
import { withIndustry } from "@/components/industries/hub/tools";
import { Breadcrumbs } from "@/components/nav/Breadcrumbs";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  Block,
  BlockLayout,
  ButtonLink,
  Cite,
  formatDate,
  KeyFacts,
  Page,
  ReviewedBy,
  ROUTES,
  SourceList,
  Tag,
  type KeyFact,
} from "@/components/ui";
import { loadProgrammes } from "@/lib/calendar/programmes";
import { PROGRAMME_LABELS } from "@/lib/calendar/types";
import { cardData } from "@/lib/companies/card";
import {
  COMPANIES,
  COMPANIES_META,
  companyByName,
  companyHref,
  companyLogo,
  getCompany,
  similarCompanies,
  type Company,
} from "@/lib/companies/data";
import { formatRange, statusOf, todayInSpain } from "@/lib/events/events";
import { loadEvents } from "@/lib/events/load";
import { fetchCompaniesPostings } from "@/lib/postings/query";
import { breadcrumbJsonLd, canonicalUrl } from "@/lib/seo/structured-data";
import {
  engineIndustry,
  getIndustry,
  industryHref,
  pageHref,
} from "../../../../../content/catalog";
import styles from "./company.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return COMPANIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const company = getCompany(slug);
  if (!company) return {};
  return {
    title: `${company.name}: qué hace y cómo se entra`,
    description: company.line,
    alternates: { canonical: canonicalUrl(companyHref(slug)) },
  };
}

const NAMES = COMPANIES.flatMap((c) => [c.name, ...(c.aliases ?? [])]);

const cites = (list: readonly number[] = []) => list.map((n) => <Cite key={n} n={n} />);

function keyFacts(c: Company): KeyFact[] {
  const cities = c.cities ?? [];
  return [
    c.founded && {
      label: "Fundación",
      icon: "calendar" as IconName,
      value: (
        <>
          {c.founded.text}
          {cites(c.founded.cite)}
        </>
      ),
    },
    c.hq && {
      label: "Sede",
      icon: "building" as IconName,
      value: (
        <>
          {c.hq.text}
          {cites(c.hq.cite)}
        </>
      ),
    },
    c.size && {
      label: "Tamaño",
      icon: "users" as IconName,
      value: (
        <>
          {c.size.text}
          {cites(c.size.cite)}
        </>
      ),
    },
    cities.length > 0 && {
      label: "En España",
      icon: "pin" as IconName,
      value: cities.join(", "),
    },
  ].filter((f): f is Exclude<typeof f, false | undefined> => Boolean(f));
}

/** Everything someone about to apply wants to know about one firm, in the order they ask it. */
export default async function CompanyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = getCompany(slug);
  if (!c) notFound();

  const main = getIndustry(c.industries[0])!;
  const name = main.short ?? main.title;
  const path = companyHref(c.slug);
  const programmes = loadProgrammes().programmes.filter((p) => companyByName(p.firm) === c);
  const today = todayInSpain();
  const events = loadEvents().events.filter((e) => companyByName(e.organiser) === c);
  const postings = (await fetchCompaniesPostings(NAMES))
    .filter((p) => companyByName(p.company) === c)
    .slice(0, 5);

  const prepare: { href: string; icon: IconName; label: string; text: string }[] = [
    {
      href: pageHref(main.slug, "proceso"),
      icon: "route",
      label: "El proceso, paso a paso",
      text: `Fases y pruebas en ${name}.`,
    },
    {
      href: pageHref(main.slug, "ejercicio"),
      icon: "gym",
      label: "Practica el ejercicio",
      text: "Lo que te pedirán resolver, sin IA y a tu ritmo.",
    },
    {
      href: withIndustry(ROUTES.questionBank, main.slug),
      icon: "question",
      label: "Preguntas de entrevista",
      text: `Las típicas de ${name}, con pistas.`,
    },
    {
      href: pageHref(main.slug, "sueldos"),
      icon: "euro",
      label: "Sueldos del sector",
      text: "Cuánto se cobra al empezar, con fuentes.",
    },
  ];

  return (
    <Page wide>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Inicio", path: "/" },
          { name: "Empresas", path: ROUTES.companies },
          { name: c.name, path },
        ])}
      />
      <Breadcrumbs
        items={[
          { href: ROUTES.home, label: "Inicio" },
          { href: ROUTES.companies, label: "Empresas" },
          { href: path, label: c.name },
        ]}
      />

      <header className={styles.head}>
        <CompanyLogo name={c.name} logo={companyLogo(c)} size="lg" />
        <div className={styles.intro}>
          <ul className={styles.tags} aria-label="Clasificación">
            <li>
              <Tag tone="accent">{c.kind}</Tag>
            </li>
            {c.industries.map((i) => (
              <li key={i}>
                <Link href={industryHref(i)} className={styles.industry}>
                  {getIndustry(i)!.title}
                </Link>
              </li>
            ))}
          </ul>
          <h1 className={styles.name}>{c.name}</h1>
          <p className={styles.line}>{c.line}</p>
          <div className={styles.actions}>
            <TrackCompany
              firm={{
                name: c.name,
                industry: engineIndustry(main.slug) ?? null,
                careers: c.careers ?? c.web,
              }}
            />
            <ButtonLink href={c.careers ?? c.web} variant="secondary" external>
              {c.careers ? "Ver su web de empleo" : "Ver su web"}
            </ButtonLink>
          </div>
        </div>
      </header>

      <KeyFacts items={keyFacts(c)} label={`Datos de ${c.name}`} />

      <div className={styles.content}>
        <BlockLayout
          aside={
            <>
              <Block title="Prepárate para entrar" icon="spark" id="preparate">
                <ul className={styles.links}>
                  {prepare.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className={styles.link}>
                        <span className={styles.linkIcon}>
                          <Icon name={l.icon} size={18} />
                        </span>
                        <span>
                          <strong>{l.label}</strong>
                          <span>{l.text}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </Block>
              <div className={styles.sources}>
                <SourceList sources={c.sources} />
                <ReviewedBy
                  reviewer={COMPANIES_META.reviewer}
                  reviewedAt={COMPANIES_META.reviewed_at}
                  nextReview={COMPANIES_META.next_review}
                />
              </div>
            </>
          }
        >
          <Block title="Quiénes son" icon="building" id="quienes-son">
            <div className={styles.prose}>
              {c.bio.map((p) => (
                <p key={p.text}>
                  {p.text}
                  {cites(p.cite)}
                </p>
              ))}
            </div>
            {c.spain?.length ? (
              <div className={styles.spain}>
                <Icon name="pin" size={18} />
                <div>
                  <h3>En España</h3>
                  {c.spain.map((p) => (
                    <p key={p.text}>
                      {p.text}
                      {cites(p.cite)}
                    </p>
                  ))}
                </div>
              </div>
            ) : null}
          </Block>

          <Block
            title="Cómo se entra"
            icon="cap"
            id="como-se-entra"
            note={
              c.entry?.length
                ? "Vías para estudiantes y recién graduados que publica la empresa."
                : undefined
            }
          >
            {c.entry?.length ? (
              <ul className={styles.entries}>
                {c.entry.map((e) => (
                  <li key={e.title} className={styles.entry}>
                    <h3>{e.title}</h3>
                    <p>
                      {e.text}
                      {cites(e.cite)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.unknown}>
                Todavía no hemos verificado un programa para estudiantes en España. Mejor decirlo
                que inventarlo: mira las vacantes en{" "}
                <External href={c.careers ?? c.web}>su web</External>.
              </p>
            )}
          </Block>

          {programmes.length > 0 || events.length > 0 ? (
            <Block
              title="Convocatorias y eventos"
              icon="calendar"
              id="convocatorias"
              action={<Link href={ROUTES.calendar}>Ver calendario</Link>}
            >
              <ul className={styles.rows}>
                {programmes.map((p) => (
                  <Row
                    key={`${p.programme}-${p.source_url}`}
                    title={PROGRAMME_LABELS[p.programme]}
                    text={p.status_note}
                    meta={
                      p.opens || p.closes
                        ? [
                            p.opens &&
                              `${p.opens < today ? "Abrió" : "Abre"} el ${formatDate(p.opens)}`,
                            p.closes &&
                              `${p.closes < today ? "Cerró" : "Cierra"} el ${formatDate(p.closes)}`,
                          ]
                            .filter(Boolean)
                            .join(", ")
                        : "Sin fechas publicadas"
                    }
                    href={p.source_url}
                  />
                ))}
                {events.map((e) => (
                  <Row
                    key={e.id}
                    title={e.name}
                    text={e.note}
                    meta={
                      e.starts
                        ? `${statusOf(e, today) === "past" ? "Última edición: " : ""}${formatRange(e.starts, e.ends)}`
                        : "Fechas en la web oficial"
                    }
                    href={e.source_url}
                  />
                ))}
              </ul>
            </Block>
          ) : null}

          {postings.length > 0 ? (
            <Block
              title="Ofertas abiertas ahora"
              icon="offers"
              id="ofertas"
              action={
                <Link href={`${ROUTES.offers}?q=${encodeURIComponent(c.name)}`}>Ver todas</Link>
              }
            >
              <ul className={styles.rows}>
                {postings.map((p) => (
                  <Row
                    key={p.id}
                    title={p.title}
                    meta={p.location ?? (p.remote ? "En remoto" : "Sin ubicación")}
                    href={p.source_url}
                  />
                ))}
              </ul>
            </Block>
          ) : null}

          <Block
            title="Qué preparar para esta empresa"
            icon="spark"
            id="consejos"
            tone="tint"
            note="Consejos de Path, no de la empresa."
          >
            <ol className={styles.tips}>
              {c.tips.map((t) =>
                typeof t === "string" ? (
                  <li key={t}>
                    <span>{t}</span>
                  </li>
                ) : (
                  <li key={t.text}>
                    <span>
                      {t.text}
                      {cites(t.cite)}
                    </span>
                  </li>
                ),
              )}
            </ol>
          </Block>
        </BlockLayout>

        <section aria-labelledby="parecidas" className={styles.similar}>
          <h2 id="parecidas" className={styles.similarTitle}>
            Empresas parecidas
          </h2>
          <div className={styles.similarGrid}>
            {similarCompanies(c).map((s) => (
              <CompanyCard key={s.slug} company={cardData(s)} />
            ))}
          </div>
        </section>
      </div>

      <ErrorReportLink pagePath={path} pageTitle={c.name} />
      <p className={styles.legal}>
        Path no está afiliado a {c.name}. El logo y el nombre son marcas de su dueño y se usan solo
        para identificarla.
      </p>
    </Page>
  );
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

function Row({
  title,
  text,
  meta,
  href,
}: {
  title: string;
  text?: string;
  meta: string;
  href: string;
}) {
  return (
    <li className={styles.row}>
      <div>
        <h3>{title}</h3>
        {text ? <p>{text}</p> : null}
      </div>
      <p className={styles.rowMeta}>{meta}</p>
      <External href={href}>
        Web oficial<span className={styles.srOnly}>: {title} (se abre en una pestaña nueva)</span>
      </External>
    </li>
  );
}
