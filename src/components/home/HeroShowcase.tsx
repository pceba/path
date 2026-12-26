"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ROUTES } from "@/components/ui";
import { HERO_SHOWCASE, type ShowcaseItem } from "./hero-showcase-data";
import styles from "./hero-showcase.module.css";

/**
 * Interactive editorial dossier card for the home hero. Lets visitors inspect real, cited
 * Spanish data (salary benchmarks, selection stages, published hiring windows and reference
 * firms) across live guides in one click, with keyboard-accessible tabs and zero layout shift.
 */
export function HeroShowcase({ items = HERO_SHOWCASE }: { items?: readonly ShowcaseItem[] }) {
  const [active, setActive] = useState(0);
  const baseId = useId();
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const current = items[active] ?? items[0]!;

  function moveFocus(next: number) {
    const idx = (next + items.length) % items.length;
    setActive(idx);
    tabRefs.current[idx]?.focus();
  }

  function onKeyDown(e: KeyboardEvent<HTMLButtonElement>, idx: number) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      moveFocus(idx + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      moveFocus(idx - 1);
    } else if (e.key === "Home") {
      e.preventDefault();
      moveFocus(0);
    } else if (e.key === "End") {
      e.preventDefault();
      moveFocus(items.length - 1);
    }
  }

  const [payMetric, processMetric, windowMetric] = current.metrics;

  return (
    <div role="region" className={styles.card} aria-label="Vista rápida de guías en España">
      <div className={styles.top}>
        <span className={styles.eyebrow}>
          <span className={styles.index}>{current.index}</span>
          <span>Expediente España</span>
        </span>
        <span className={styles.sources}>{current.sourcesLabel}</span>
      </div>

      <div className={styles.tablist} role="tablist" aria-label="Elige una industria">
        {items.map((item, i) => {
          const selected = i === active;
          return (
            <button
              key={item.slug}
              ref={(el) => {
                tabRefs.current[i] = el;
              }}
              id={`${baseId}-tab-${item.slug}`}
              type="button"
              role="tab"
              aria-selected={selected}
              aria-controls={`${baseId}-panel-${item.slug}`}
              tabIndex={selected ? 0 : -1}
              className={styles.tab}
              onClick={() => setActive(i)}
              onKeyDown={(e) => onKeyDown(e, i)}
            >
              {item.tabLabel}
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel-${current.slug}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${current.slug}`}
        className={styles.panel}
      >
        <div className={styles.panelHead}>
          <h2 className={styles.panelTitle}>{current.fullTitle}</h2>
          <p className={styles.panelLine}>{current.headline}</p>
        </div>

        <div className={styles.featured}>
          <div className={styles.metricHead}>
            <span className={styles.metricLabel}>{payMetric.label}</span>
            <Link href={payMetric.sourceHref} className={styles.cite}>
              {payMetric.sourceLabel} <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <p className={styles.featuredValue}>{payMetric.value}</p>
          <p className={styles.metricDetail}>{payMetric.detail}</p>
        </div>

        <div className={styles.metaGrid}>
          {[processMetric, windowMetric].map((m) => (
            <div key={m.label} className={styles.metaBox}>
              <div className={styles.metricHead}>
                <span className={styles.metricLabel}>{m.label}</span>
              </div>
              <p className={styles.metaValue}>{m.value}</p>
              <p className={styles.metricDetail}>{m.detail}</p>
              <Link href={m.sourceHref} className={styles.citeInline}>
                <span>
                  Fuente: {m.sourceLabel} <span aria-hidden="true">↗</span>
                </span>
              </Link>
            </div>
          ))}
        </div>

        <div className={styles.firmsBlock}>
          <span className={styles.firmsLabel}>Firmas analizadas</span>
          <ul className={styles.firms}>
            {current.firms.map((firm) => (
              <li key={firm} className={styles.firm}>
                {firm}
              </li>
            ))}
          </ul>
        </div>

        <div className={styles.cardActions}>
          <Link href={current.guideHref} className={styles.primaryLink}>
            {current.guideLabel} <span aria-hidden="true">→</span>
          </Link>
          <Link href={current.exerciseHref} className={styles.secondaryLink}>
            {current.exerciseLabel}
          </Link>
        </div>
      </div>

      <div className={styles.foot}>
        <span className={styles.footText}>¿Dudas entre las 7 industrias?</span>
        <Link href={ROUTES.diagnostic} className={styles.footLink}>
          Hacer diagnóstico (2 min) <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
  );
}
