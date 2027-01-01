"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode, type RefObject } from "react";
import { Icon } from "@/components/icons";
import { resolveDismissFallback, useDismissFocus } from "@/lib/a11y/focus";
import { Button } from "./Button";
import { Sheet } from "./Sheet";
import buttonStyles from "./button.module.css";
import styles from "./filter-bar.module.css";

/** Container width (rem) under which the chip groups move into a sheet. Matches the CSS. */
const NARROW_REM = 40;
const BAR_CONTROL_SELECTOR =
  'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href]';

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
  onReset,
  resetHref,
  clientReset = false,
  resetLabel = "Quitar filtros",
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
  /** Clears client-side filters. Shown inline and in the mobile sheet footer when activeCount > 0. */
  onReset?: () => void;
  /** Clears server-side URL filters via navigation. Can be combined with `onReset`. */
  resetHref?: string;
  /** When true with `resetHref` and `onReset`, plain clicks prevent navigation and run `onReset`. */
  clientReset?: boolean;
  /** Label for the reset control. */
  resetLabel?: string;
  children?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const barRef = useRef<HTMLDivElement>(null);
  const narrow = useNarrow(barRef);
  const Landmark = landmark === "navigation" ? "nav" : "section";
  const showReset = activeCount > 0 && Boolean(onReset || resetHref);
  const { markDismissed: markResetDismissed } = useDismissFocus(showReset, undefined, {
    getFallback: () =>
      resolveDismissFallback({
        root: barRef.current,
        selectors: [BAR_CONTROL_SELECTOR],
        includeHeadingFallback: false,
      }) ?? barRef.current,
  });
  const handleReset = (fromSheet: boolean) => {
    if (!fromSheet) markResetDismissed();
    onReset?.();
    setOpen(false);
  };
  const renderReset = (variant: "ghost" | "secondary", fromSheet = false) =>
    resetHref ? (
      clientReset && onReset ? (
        <a
          href={resetHref}
          className={`${buttonStyles.button} ${buttonStyles[variant]}`}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
            e.preventDefault();
            handleReset(fromSheet);
          }}
        >
          {resetLabel}
        </a>
      ) : (
        <Link
          href={resetHref}
          scroll={false}
          className={`${buttonStyles.button} ${buttonStyles[variant]}`}
          onClick={() => handleReset(fromSheet)}
        >
          {resetLabel}
        </Link>
      )
    ) : (
      <Button variant={variant} onClick={() => handleReset(fromSheet)}>
        {resetLabel}
      </Button>
    );

  return (
    <Landmark aria-label={label} className={styles.panel}>
      <div className={styles.bar} ref={barRef} tabIndex={-1}>
        {search || sort || extras || children || showReset ? (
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
                <Icon name="filter" size={16} className={styles.icon} />
                {label}
                {activeCount > 0 ? <span className={styles.badge}>{activeCount}</span> : null}
              </button>
            ) : null}
            {showReset ? <div className={styles.reset}>{renderReset("ghost", false)}</div> : null}
          </div>
        ) : null}
        {children && !narrow ? <div className={styles.body}>{children}</div> : null}
        {children && narrow ? (
          <Sheet open={open} onClose={() => setOpen(false)} title={label}>
            <div className={styles.sheetBody}>{children}</div>
            <div className={styles.sheetFoot}>
              {showReset ? renderReset("secondary", true) : null}
              <Button onClick={() => setOpen(false)}>Ver resultados</Button>
            </div>
          </Sheet>
        ) : null}
      </div>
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
      <span className={hideLabel ? "sr-only" : styles.fieldLabel}>{label}</span>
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
