"use client";

import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import styles from "./filter-bar.module.css";

/** Container width (rem) under which the chip groups move into a sheet. Matches the CSS. */
const NARROW_REM = 40;

/** True while the element is narrower than `NARROW_REM`. False on the server and first render. */
function useNarrow(ref: RefObject<HTMLElement | null>) {
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
    const measure = () => setNarrow(el.getBoundingClientRect().width < NARROW_REM * rem);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return narrow;
}

/** One labelled row of chips inside a `FilterBar`. */
export function FilterGroup({ label, children }: { label: string; children: ReactNode }) {
  const id = useId();
  return (
    <div className={styles.group}>
      <p className={styles.groupLabel} id={id}>
        {label}
      </p>
      <div role="group" aria-labelledby={id} className={styles.chips}>
        {children}
      </div>
    </div>
  );
}

/**
 * Toolbar for filtering a list: an always-visible row (`search`, `sort`) and the chip groups
 * (`children`, usually `FilterGroup`s). Below 40 rem the groups collapse behind a "Filtros"
 * button that opens a bottom sheet (thumb reach); from 40 rem up they are always shown.
 *
 * Keep filter state in the URL with `useFilterParams` (or links, see `Chip href`).
 * Not for a single toggle (use `Chip`) or for form fields (use `Field`).
 */
export function FilterBar({
  search,
  sort,
  extras,
  activeCount = 0,
  label = "Filtros",
  landmark = "region",
  children,
}: {
  search?: ReactNode;
  sort?: ReactNode;
  /** Extra toggles next to the search (a "Guardados" chip). */
  extras?: ReactNode;
  /** Number of active filters, shown on the disclosure button. */
  activeCount?: number;
  /** Accessible name of the toolbar and text of the disclosure button. */
  label?: string;
  /** navigation when the chips are links that change the URL (server-side filters). */
  landmark?: "region" | "navigation";
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLElement>(null);
  const narrow = useNarrow(barRef);
  const Landmark = landmark === "navigation" ? "nav" : "section";
  return (
    <Landmark aria-label={label} className={styles.bar} ref={barRef}>
      {search || sort || extras || children ? (
        <div className={styles.top}>
          {search ? <div className={styles.search}>{search}</div> : null}
          {sort ? <div className={styles.sort}>{sort}</div> : null}
          {extras ? <div className={styles.sort}>{extras}</div> : null}
          {children ? (
            <button
              type="button"
              className={styles.toggle}
              aria-haspopup="dialog"
              aria-expanded={open && narrow}
              onClick={() => setOpen(true)}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
                <path
                  d="M4 7h16M7 12h10M10 17h4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
              {label}
              {activeCount > 0 ? <span className={styles.badge}>{activeCount}</span> : null}
            </button>
          ) : null}
        </div>
      ) : null}
      {children && !narrow ? <div className={styles.body}>{children}</div> : null}
      {children && narrow ? (
        <Sheet open={open} onClose={() => setOpen(false)} title={label}>
          <div className={styles.sheetBody}>{children}</div>
          <div className={styles.sheetFoot}>
            <Button onClick={() => setOpen(false)}>Ver resultados</Button>
          </div>
        </Sheet>
      ) : null}
    </Landmark>
  );
}

/** Search box for a FilterBar. The label stays in the accessibility tree; `hideLabel` hides it visually. */
export function SearchField({
  label,
  value,
  onChange,
  placeholder,
  maxLength,
  hideLabel = true,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  maxLength?: number;
  hideLabel?: boolean;
}) {
  return (
    <label className={styles.field}>
      <span className={hideLabel ? styles.srOnly : styles.fieldLabel}>{label}</span>
      <input
        type="search"
        className={styles.control}
        value={value}
        placeholder={placeholder}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

/** Native select for a FilterBar (sort order, or a single-choice filter). For two or three modes prefer Segmented. */
export function SortSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className={styles.field}>
      <span className={styles.fieldLabel}>{label}</span>
      <select className={styles.control} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
