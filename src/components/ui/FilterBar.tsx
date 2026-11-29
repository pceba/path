"use client";

import { useId, useState, type ReactNode } from "react";
import styles from "./filter-bar.module.css";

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
 * disclosure; from 40 rem up they are always shown.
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
  const bodyId = useId();
  const Landmark = landmark === "navigation" ? "nav" : "section";
  return (
    <Landmark aria-label={label} className={styles.bar}>
      {search || sort || extras || children ? (
        <div className={styles.top}>
          {search ? <div className={styles.search}>{search}</div> : null}
          {sort ? <div className={styles.sort}>{sort}</div> : null}
          {extras ? <div className={styles.sort}>{extras}</div> : null}
          {children ? (
            <button
              type="button"
              className={styles.toggle}
              aria-expanded={open}
              aria-controls={bodyId}
              onClick={() => setOpen((v) => !v)}
            >
              {label}
              {activeCount > 0 ? <span className={styles.badge}>{activeCount}</span> : null}
              <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.chevron}>
                <path
                  d="M6 9l6 6 6-6"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          ) : null}
        </div>
      ) : null}
      {children ? (
        <div id={bodyId} className={styles.body} data-open={open}>
          {children}
        </div>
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
