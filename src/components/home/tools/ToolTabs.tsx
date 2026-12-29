"use client";

import { useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import { ButtonLink } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import type { HomeTool } from "./tools-data";
import styles from "./tools.module.css";

/**
 * WAI-ARIA tabs: the tools on the left (a row that scrolls sideways on phones), the selected one's
 * view on the right. Automatic activation; arrows move, Home and End jump. The view is a picture of
 * the tool, not the tool: it is inert and has a text alternative.
 */
export function ToolTabs({ tools }: { tools: readonly (HomeTool & { preview: ReactNode })[] }) {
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
    refs.current[to]?.scrollIntoView({ block: "nearest", inline: "nearest" });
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
            <span className={styles.tabIcon}>
              <Icon name={t.icon} size={20} />
            </span>
            <span className={styles.tabText}>
              <span className={styles.tabName}>{t.name}</span>
              <span className={styles.tabLine}>{t.line}</span>
            </span>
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
          <div className={styles.stage} role="img" aria-label={t.alt}>
            <div className={styles.view} inert>
              {t.preview}
            </div>
          </div>
          <div className={styles.panelText}>
            <p className={styles.text}>{t.text}</p>
            <div className={styles.panelActions}>
              <ButtonLink href={t.href} arrow>
                {t.cta}
              </ButtonLink>
              {t.sample ? <Tag tone="muted">Ejemplo con datos ficticios</Tag> : null}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
