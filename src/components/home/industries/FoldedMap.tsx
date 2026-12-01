import Link from "next/link";
import type { CSSProperties } from "react";
import { INDUSTRIES, industryHref, type Industry } from "../../../../content/catalog";
import { ROUTES } from "@/components/ui";
import { TOPO_H, TOPO_W, topoArt } from "./topo";
import styles from "./industries.module.css";

/**
 * The home's industries as a folded paper map (docs/briefs/home_industries.md): one fold per
 * entry of `INDUSTRIES`, in catalogue order, in a single row. One fold is open at a time; opening
 * is pure CSS (hover, keyboard focus, and the first fold by default), so this stays a server
 * component and the art is drawn once on the server. Nothing here knows how many industries
 * there are.
 */

const STATUS = {
  full: { word: "Guía completa", name: "guía completa" },
  outline: { word: "Capítulos en esquema", name: "capítulos en esquema" },
} as const;

/** The art of one fold: closed contour rings, a dashed route and (full guides) a pennant. */
function FoldArt({ slug, full }: { slug: string; full: boolean }) {
  const art = topoArt(slug, full);
  return (
    <svg
      className={styles.art}
      viewBox={`0 0 ${TOPO_W} ${TOPO_H}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <rect className={styles.artBase} width={TOPO_W} height={TOPO_H} />
      {art.levels.map((l, k) => (
        <path key={k} d={l.d} className={styles.level} style={{ "--t": l.tint } as CSSProperties} />
      ))}
      <path d={art.route} className={styles.artRoute} />
      {art.pennant && (
        <>
          <path d={art.pennant.pole} className={styles.pole} />
          <path d={art.pennant.flag} className={styles.flag} />
        </>
      )}
    </svg>
  );
}

/** The chapter route: one stop per chapter, solid for a full guide, dashed and hollow otherwise. */
function ChapterRoute({ stops, full }: { stops: number; full: boolean }) {
  const W = 230;
  const pad = 5;
  const step = stops > 1 ? (W - pad * 2) / (stops - 1) : 0;
  return (
    <svg
      className={styles.chapters}
      viewBox={`0 0 ${W} 14`}
      aria-hidden="true"
      focusable="false"
      data-full={full}
    >
      <line x1={pad} y1="7" x2={W - pad} y2="7" className={styles.chapterLine} />
      {Array.from({ length: stops }, (_, k) => (
        <circle key={k} cx={pad + k * step} cy="7" r="3.5" className={styles.chapterStop} />
      ))}
    </svg>
  );
}

function Fold({ industry }: { industry: Industry }) {
  const full = industry.status === "live";
  const status = full ? STATUS.full : STATUS.outline;
  const lineId = `fold-line-${industry.slug}`;
  return (
    <li className={styles.fold}>
      <Link
        href={industryHref(industry.slug)}
        className={styles.pleat}
        aria-describedby={lineId}
        data-full={full}
      >
        <FoldArt slug={industry.slug} full={full} />
        <span className={styles.crease} aria-hidden="true" />
        <span className={styles.label}>
          <span className={styles.dot} aria-hidden="true" />
          <span className={styles.labelText}>{industry.title}</span>
          <span className={styles.srOnly}>, {status.name}</span>
        </span>
        <span className={styles.card} aria-hidden="true">
          <span className={styles.status}>{status.word}</span>
          <span className={styles.cardName}>{industry.title}</span>
          <span className={styles.cardLine}>{industry.line}</span>
          <ChapterRoute stops={industry.sections.length} full={full} />
          <span className={styles.open}>Abrir la guía →</span>
        </span>
        {/* The line the link is described by (the card above is hidden from assistive tech). */}
        <span id={lineId} className={styles.srOnly}>
          {industry.line}
        </span>
      </Link>
    </li>
  );
}

/** A tiny contour swatch for the legend, drawn with the same classes as the folds' art. */
function Swatch({ full }: { full: boolean }) {
  return (
    <svg
      className={styles.swatch}
      viewBox="0 0 26 12"
      aria-hidden="true"
      focusable="false"
      data-full={full}
    >
      <path
        d="M1 11C6 1 20 1 25 11Z"
        className={styles.level}
        style={{ "--t": full ? 0.5 : 0.7 } as CSSProperties}
      />
    </svg>
  );
}

export function FoldedMap() {
  return (
    <>
      <div className={styles.sheet}>
        <span className={styles.mark} data-corner="tl" aria-hidden="true" />
        <span className={styles.mark} data-corner="tr" aria-hidden="true" />
        <span className={styles.mark} data-corner="bl" aria-hidden="true" />
        <span className={styles.mark} data-corner="br" aria-hidden="true" />
        <ul className={styles.row}>
          {INDUSTRIES.map((i) => (
            <Fold key={i.slug} industry={i} />
          ))}
        </ul>
      </div>
      <div className={styles.foot}>
        <div className={styles.legend} role="group" aria-label="Leyenda">
          <span className={styles.legendTitle}>Leyenda</span>
          <span className={styles.legendItem}>
            <Swatch full />
            {STATUS.full.word}
          </span>
          <span className={styles.legendItem}>
            <Swatch full={false} />
            {STATUS.outline.word}
          </span>
        </div>
        <div className={styles.more}>
          <svg className={styles.scale} viewBox="0 0 80 8" aria-hidden="true" focusable="false">
            {[0, 1, 2, 3].map((k) => (
              <rect key={k} x={k * 20} y="2" width="20" height="4" data-on={k % 2 === 0} />
            ))}
          </svg>
          <Link href={ROUTES.industries} className={styles.moreLink}>
            Ver el mapa de industrias <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </>
  );
}
