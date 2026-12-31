"use client";

import Link from "next/link";
import type { FormEvent, MouseEvent } from "react";
import { Scene } from "@/components/art/Scene";
import {
  Button,
  ButtonLink,
  Chip,
  EmptyState,
  FilterBar,
  FilterGroup,
  Notice,
  Page,
  PageHeader,
  ROUTES,
} from "@/components/ui";
import {
  bankHref,
  countByType,
  filterQuestions,
  hasOwnQuestions,
  QUESTION_TYPES,
  type QuestionType,
} from "@/lib/question-bank/questions";
import { INDUSTRIES, industryHref, type Industry } from "../../../content/catalog";
import { PrintButton } from "./PrintButton";
import { QuestionBlock } from "./QuestionBlock";
import styles from "./question-bank.module.css";

export type BankParams = { industria?: string; tipo?: string; q?: string };

const label = (i: Industry) => i.short ?? i.title;

/**
 * The bank page body. Filter chips and search stay synced with `?industria=&tipo=&q=` on the
 * client while the `<Suspense>` fallback renders the complete unfiltered bank in static HTML.
 * The page is the print view too: `@media print` in the CSS module hides the shell, the filters
 * and the practice links.
 */
export function QuestionBank({
  industry,
  type,
  text,
  onSelectIndustry,
  onSelectType,
  onSearchSubmit,
  onClearAll,
}: {
  industry?: Industry;
  type?: QuestionType;
  text: string;
  onSelectIndustry?: (slug: string | undefined) => void;
  onSelectType?: (type: QuestionType | undefined) => void;
  onSearchSubmit?: (text: string) => void;
  onClearAll?: () => void;
}) {
  const base = ROUTES.questionBank;
  const active = { industria: industry?.slug, tipo: type, q: text || undefined };
  const questions = filterQuestions({ industry: industry?.slug, type, text });
  const counts = countByType(industry?.slug);
  const activeCount = [industry, type, text].filter(Boolean).length;
  const typeLabel = QUESTION_TYPES.find((t) => t.id === type)?.plural.toLowerCase();

  const handleSubmit = onSearchSubmit
    ? (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const raw = new FormData(e.currentTarget).get("q");
        const next = typeof raw === "string" ? raw.trim().slice(0, 80) : "";
        onSearchSubmit(next);
      }
    : undefined;

  const handleClearClick = onClearAll
    ? (e: MouseEvent<HTMLAnchorElement>) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        onClearAll();
      }
    : undefined;

  // What the printed sheet says it contains, so a loose page is never a mystery.
  const printed = [
    industry ? label(industry) : "Todas las industrias",
    typeLabel ?? "todos los tipos",
    text ? `texto «${text}»` : null,
  ]
    .filter(Boolean)
    .join(", ");

  const groups = QUESTION_TYPES.map((t) => ({
    type: t,
    items: questions.filter((q) => q.type === t.id),
  })).filter((g) => g.items.length > 0);

  let n = 0;
  const ownless = industry ? !hasOwnQuestions(industry.slug) : false;

  return (
    <Page wide>
      <div className={styles.root}>
        <div className={`${styles.pageHead} ${styles.noPrint}`}>
          <PageHeader
            aside={<Scene kind="questions" />}
            trail={[{ href: ROUTES.prep, label: "Preparación" }]}
            title="Banco de preguntas y rúbricas"
            lead="Las preguntas que usa la Práctica con IA, en una lista que puedes filtrar e imprimir. Cada una trae los criterios con los que se puntúa una respuesta. Puedes ensayarla en voz alta con otra persona y puntuarte con la hoja."
          />
        </div>

        <div className={styles.printHead}>
          <p className={styles.printTitle}>Banco de preguntas y rúbricas</p>
          <p className={styles.printSub}>
            {printed}. Puntúa cada criterio del 1 al 5 (1 muy flojo, 3 aceptable para prácticas, 5
            sobresaliente), la escala de la valoración de la Práctica con IA. pathcareers.app
          </p>
        </div>

        <div className={`${styles.controls} ${styles.noPrint}`}>
          <FilterBar
            label="Filtros del banco"
            landmark="navigation"
            activeCount={activeCount}
            search={
              <form
                method="get"
                action={base}
                role="search"
                className={styles.search}
                onSubmit={handleSubmit}
              >
                {industry ? <input type="hidden" name="industria" value={industry.slug} /> : null}
                {type ? <input type="hidden" name="tipo" value={type} /> : null}
                <label className={styles.searchLabel}>
                  <span className="sr-only">Buscar en las preguntas</span>
                  <input
                    key={text}
                    type="search"
                    name="q"
                    defaultValue={text}
                    maxLength={80}
                    placeholder="Buscar: WACC, equipo, mercado"
                    className={styles.searchInput}
                  />
                </label>
                <Button type="submit" variant="secondary">
                  Buscar
                </Button>
              </form>
            }
          >
            <FilterGroup label="Industria">
              <Chip
                href={bankHref(base, { ...active, industria: undefined })}
                pressed={!industry}
                onClick={onSelectIndustry ? () => onSelectIndustry(undefined) : undefined}
              >
                Todas
              </Chip>
              {INDUSTRIES.map((i) => (
                <Chip
                  key={i.slug}
                  href={bankHref(base, { ...active, industria: i.slug })}
                  pressed={industry?.slug === i.slug}
                  onClick={onSelectIndustry ? () => onSelectIndustry(i.slug) : undefined}
                >
                  {label(i)}
                </Chip>
              ))}
            </FilterGroup>
            <FilterGroup label="Tipo">
              <Chip
                href={bankHref(base, { ...active, tipo: undefined })}
                pressed={!type}
                onClick={onSelectType ? () => onSelectType(undefined) : undefined}
              >
                Todos
              </Chip>
              {QUESTION_TYPES.map((t) => (
                <Chip
                  key={t.id}
                  href={bankHref(base, { ...active, tipo: t.id })}
                  pressed={type === t.id}
                  count={counts[t.id]}
                  onClick={onSelectType ? () => onSelectType(t.id) : undefined}
                >
                  {t.label}
                </Chip>
              ))}
            </FilterGroup>
          </FilterBar>

          <div className={styles.summary}>
            <p className={styles.count} role="status">
              {questions.length === 1 ? "1 pregunta" : `${questions.length} preguntas`}
              {industry ? ` para ${label(industry)}` : ""}
            </p>
            <div className={styles.summaryActions}>
              {activeCount > 0 ? (
                handleClearClick ? (
                  <a href={base} className={styles.clear} onClick={handleClearClick}>
                    Quitar filtros
                  </a>
                ) : (
                  <Link href={base} className={styles.clear}>
                    Quitar filtros
                  </Link>
                )
              ) : null}
              {questions.length > 0 ? <PrintButton label="Imprimir esta lista" /> : null}
            </div>
          </div>

          {industry && ownless && !type && !text ? (
            <Notice>
              De {label(industry)} solo tenemos preguntas de comportamiento, que valen para
              cualquier industria. Los casos y las preguntas técnicas de esta industria aún no están
              en el banco.
            </Notice>
          ) : null}
        </div>

        {questions.length === 0 ? (
          <div className={styles.noPrint}>
            <EmptyState
              title="No hay preguntas con estos filtros"
              headingLevel="h2"
              action={
                <>
                  <ButtonLink href={base} variant="secondary" onClick={handleClearClick}>
                    Quitar filtros
                  </ButtonLink>
                  {industry ? (
                    <ButtonLink href={industryHref(industry.slug)} variant="ghost">
                      Ver la guía de {label(industry)}
                    </ButtonLink>
                  ) : (
                    <ButtonLink href={ROUTES.practiceAi} variant="ghost">
                      Ir a la Práctica con IA
                    </ButtonLink>
                  )}
                </>
              }
            >
              {industry && ownless && type && type !== "comportamiento" ? (
                <p>
                  Del banco, {label(industry)} solo tiene preguntas de comportamiento. En la
                  Práctica con IA puedes ensayar un caso o una entrevista técnica general con tu
                  propia clave.
                </p>
              ) : (
                <p>
                  Prueba con otra palabra o quita un filtro. El banco solo incluye las preguntas que
                  ya usa la Práctica con IA.
                </p>
              )}
            </EmptyState>
          </div>
        ) : (
          groups.map((g) => (
            <section key={g.type.id} className={styles.group} aria-labelledby={`g-${g.type.id}`}>
              <h2 className={styles.groupTitle} id={`g-${g.type.id}`}>
                {g.type.plural}
              </h2>
              <ol className={styles.list}>
                {g.items.map((q) => (
                  <QuestionBlock key={q.id} q={q} n={++n} />
                ))}
              </ol>
            </section>
          ))
        )}

        <aside className={`${styles.origin} ${styles.noPrint}`} aria-label="De dónde salen">
          <h2 className={styles.originTitle}>De dónde salen las preguntas</h2>
          <p>
            Son las mismas que hace el entrevistador de la Práctica con IA: el arranque de cada caso
            de ejemplo y los temas de sus guiones de técnicas y de comportamiento, puestos como
            pregunta. No hay respuestas modelo: los criterios son los que usa la valoración de esa
            herramienta. Los casos y sus cifras son inventados. Para ensayar con un entrevistador
            que responde, usa la <Link href={ROUTES.practiceAi}>Práctica con IA</Link> con tu propia
            clave.
          </p>
        </aside>
      </div>
    </Page>
  );
}
