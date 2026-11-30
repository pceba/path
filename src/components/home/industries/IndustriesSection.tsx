import Image from "next/image";
import Link from "next/link";
import { INDUSTRIES, industryHref, type Industry } from "../../../../content/catalog";
import { CoverArt } from "@/components/marketing/CoverArt";
import { IndustryCard, industryFact } from "@/components/marketing/IndustryCard";
import { ButtonLink, ROUTES } from "@/components/ui";
import { INDUSTRY_NOTES } from "./notes";
import styles from "./industries.module.css";

/** The guide shown large: the live guide with the most pages. */
function featuredOf(list: readonly Industry[]): Industry {
  const live = list.filter((i) => i.status === "live");
  const size = (i: Industry) => i.sections.length + i.segments.length;
  return [...live].sort((a, b) => size(b) - size(a))[0] ?? list[0]!;
}

/**
 * Home section "Industrias": one featured live guide with a real photo, the other live guides as
 * photo cards, and the guides in preparation as a compact row with their cover art. Every card
 * says who hires and when, restated from the guide (`notes.ts`).
 */
export function IndustriesSection() {
  const featured = featuredOf(INDUSTRIES);
  const others = INDUSTRIES.filter((i) => i.status === "live" && i.slug !== featured.slug);
  const preparing = INDUSTRIES.filter((i) => i.status === "preparing");

  return (
    <section className={styles.section} aria-labelledby="industrias-titulo">
      <header className={styles.head}>
        <h2 id="industrias-titulo" className={styles.title}>
          Una guía para cada puerta de entrada
        </h2>
        <p className={styles.lead}>
          Escritas a mano y con fuentes: cómo funciona cada industria, quién contrata en España y
          cuándo abre sus procesos.
        </p>
      </header>

      <Featured industry={featured} />

      <ul className={styles.grid}>
        {others.map((i) => (
          <li key={i.slug}>
            <IndustryCard industry={i} details={INDUSTRY_NOTES[i.slug]} />
          </li>
        ))}
      </ul>

      {preparing.length ? (
        <div className={styles.soon}>
          <h3 className={styles.soonTitle}>En preparación</h3>
          <ul className={styles.soonList}>
            {preparing.map((i) => (
              <li key={i.slug}>
                <Link href={industryHref(i.slug)} className={styles.soonItem}>
                  <span className={styles.soonArt} aria-hidden="true">
                    <CoverArt slug={i.slug} size="thumb" />
                  </span>
                  <span className={styles.soonText}>
                    <span className={styles.soonName}>{i.title}</span>
                    <span className={styles.soonLine}>{i.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <p className={styles.more}>
        <Link href={ROUTES.industries} className={styles.moreLink}>
          Ver el mapa de industrias <span aria-hidden="true">→</span>
        </Link>
      </p>
    </section>
  );
}

function Featured({ industry }: { industry: Industry }) {
  const note = INDUSTRY_NOTES[industry.slug];
  const pages = [...industry.sections, ...industry.segments];
  const pick = ["como-funciona", "empresas", "caso-practico", "proceso"];
  const start = pick
    .map((slug) => pages.find((p) => p.slug === slug))
    .filter((p) => p !== undefined)
    .slice(0, 3);

  return (
    <article className={styles.featured} aria-labelledby={`destacada-${industry.slug}`}>
      <figure className={styles.figure}>
        {note?.photo ? (
          <>
            <Image
              src={note.photo.src}
              alt={note.photo.alt}
              sizes="(min-width: 64rem) 52rem, 100vw"
              placeholder="blur"
              className={styles.photo}
            />
            <figcaption className={styles.credit}>{note.photo.credit}</figcaption>
          </>
        ) : (
          <CoverArt slug={industry.slug} size="hero" />
        )}
      </figure>
      <div className={styles.featuredBody}>
        <p className={styles.fact}>{industryFact(industry)}</p>
        <h3 id={`destacada-${industry.slug}`} className={styles.featuredName}>
          {industry.title}
        </h3>
        <p className={styles.featuredLine}>{industry.line}</p>
        {note ? (
          <dl className={styles.details}>
            <div>
              <dt>Quién contrata</dt>
              <dd>{note.who}</dd>
            </div>
            <div>
              <dt>Cuándo</dt>
              <dd>{note.when}</dd>
            </div>
          </dl>
        ) : null}
        <div className={styles.actions}>
          <ButtonLink href={industryHref(industry.slug)} arrow>
            Leer la guía
          </ButtonLink>
          {start.length ? (
            <ul className={styles.starts} aria-label={`Páginas de ${industry.title} para empezar`}>
              {start.map((p) => (
                <li key={p.slug}>
                  <Link href={`${industryHref(industry.slug)}/${p.slug}`}>{p.title}</Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>
    </article>
  );
}
