"use client";

import Image from "next/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { SCREEN, screenSrc, type HomeTool } from "./tools-data";
import styles from "./tools.module.css";

/**
 * Vertical WAI-ARIA tabs: the tools on the left, the selected one's screenshot on the right
 * (stacked on phones). Automatic activation; Up/Down (and Left/Right) move, Home and End jump.
 * Each panel holds the light and the dark screenshot; CSS shows the one for the current theme,
 * and hidden panels' images are lazy, so only the visible one loads.
 */
export function ToolTabs({ tools }: { tools: HomeTool[] }) {
  const base = useId();
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const last = tools.length - 1;
    const prev = e.key === "ArrowUp" || e.key === "ArrowLeft";
    const next = e.key === "ArrowDown" || e.key === "ArrowRight";
    const to = next
      ? active === last
        ? 0
        : active + 1
      : prev
        ? active === 0
          ? last
          : active - 1
        : e.key === "Home"
          ? 0
          : e.key === "End"
            ? last
            : null;
    if (to === null) return;
    e.preventDefault();
    setActive(to);
    refs.current[to]?.focus();
  }

  return (
    <div className={styles.tabs}>
      <div
        role="tablist"
        aria-label="Herramientas"
        aria-orientation="vertical"
        className={styles.list}
        onKeyDown={onKeyDown}
      >
        {tools.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            role="tab"
            type="button"
            id={`${base}-tab-${t.id}`}
            aria-controls={`${base}-panel-${t.id}`}
            aria-selected={i === active}
            tabIndex={i === active ? 0 : -1}
            className={styles.tab}
            onClick={() => setActive(i)}
          >
            <span className={styles.tabName}>{t.name}</span>
            <span className={styles.tabLine}>{t.line}</span>
          </button>
        ))}
      </div>
      {tools.map((t, i) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`${base}-panel-${t.id}`}
          aria-labelledby={`${base}-tab-${t.id}`}
          hidden={i !== active}
          className={styles.panel}
        >
          <figure className={styles.figure}>
            <div className={styles.frame}>
              {(["light", "dark"] as const).map((theme) => (
                <Image
                  key={theme}
                  src={screenSrc(t.id, theme)}
                  alt={t.alt}
                  width={SCREEN.width}
                  height={SCREEN.height}
                  sizes="(min-width: 64rem) 52rem, 100vw"
                  className={styles.shot}
                  data-theme-shot={theme}
                />
              ))}
            </div>
            <figcaption className={styles.caption}>
              {t.sample ? "Captura real con datos ficticios." : "Captura real."}
            </figcaption>
          </figure>
          <div className={styles.panelText}>
            <p className={styles.text}>{t.text}</p>
            <ButtonLink href={t.href} variant="secondary" arrow>
              {t.cta}
            </ButtonLink>
          </div>
        </div>
      ))}
    </div>
  );
}
