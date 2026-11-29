"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { iconGlyph, type IconName } from "../icons";
import { requestPalette } from "../nav/palette-events";
import { Sheet } from "./Sheet";
import { ROUTES, TOOLS } from "./site-data";
import styles from "./bottom-bar.module.css";

const TOOL_ICONS = {
  [ROUTES.diagnostic]: "diagnostic",
  [ROUTES.fit]: "fit",
  [ROUTES.cv]: "type-guide",
  [ROUTES.tracker]: "tracker",
  [ROUTES.practice]: "practice",
  [ROUTES.offers]: "offers",
  [ROUTES.calendar]: "calendar",
  [ROUTES.week]: "calendar",
} as const;

/** Scroll distance (px) before the bar reacts, so a jittery thumb does not make it flicker. */
const DOWN_AFTER = 12;
const UP_AFTER = 6;
/** How long the bar waits to come back after a field loses focus (see `onFocusOut`). */
const SETTLE_MS = 250;
/** The bar never hides in the first screenful. */
const ALWAYS_SHOWN_ABOVE = 96;

const isCurrent = (path: string, href: string) =>
  href === "/" ? path === "/" : path === href || path.startsWith(`${href}/`);

const isEditable = (el: EventTarget | null) =>
  el instanceof HTMLElement &&
  (el.matches(
    "input:not([type=checkbox],[type=radio],[type=button],[type=submit]), textarea, select",
  ) ||
    el.isContentEditable);

/**
 * An icon from the shared set, drawn from its shapes without `data-icon`: the art gallery spec
 * counts `svg[data-icon]` on every page, so the chrome that is on all pages must not add to it.
 */
const Glyph = ({ name, className }: { name: IconName; className?: string }) => (
  <svg
    viewBox="0 0 24 24"
    width={24}
    height={24}
    fill="none"
    stroke="currentColor"
    strokeWidth={1.5}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden
    className={className}
  >
    {iconGlyph(name)}
  </svg>
);

const HomeGlyph = () => (
  <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" aria-hidden>
    <path
      d="M4 11l8-6.5L20 11v8.5a.5.5 0 01-.5.5H15v-5.5H9V20H4.5a.5.5 0 01-.5-.5z"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);
const IndustriesGlyph = () => (
  <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" aria-hidden>
    <rect x="4" y="4" width="7" height="7" rx="1.5" strokeWidth="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" strokeWidth="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" strokeWidth="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" strokeWidth="1.5" />
  </svg>
);
const ToolsGlyph = () => (
  <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" aria-hidden>
    <path d="M5 7h14M5 12h14M5 17h14" strokeWidth="1.5" strokeLinecap="round" />
    <circle cx="9" cy="7" r="1.6" fill="var(--color-bg)" strokeWidth="1.5" />
    <circle cx="15" cy="12" r="1.6" fill="var(--color-bg)" strokeWidth="1.5" />
    <circle cx="8" cy="17" r="1.6" fill="var(--color-bg)" strokeWidth="1.5" />
  </svg>
);

function Item({ label, icon, current }: { label: string; icon: ReactNode; current: boolean }) {
  return (
    <>
      <span className={styles.icon} data-current={current || undefined}>
        {icon}
      </span>
      <span className={styles.label}>{label}</span>
    </>
  );
}

/**
 * Phone tool bar (< 768 px): Inicio, Industrias, Herramientas (a sheet), Candidaturas, Buscar.
 * It hides while the page scrolls down and returns on scroll up, never covers a focused field
 * (it steps aside while you type) and pads for the home indicator with `env(safe-area-inset-*)`.
 * It publishes its state on `<html data-bottom-bar>` so `StickyActions` can sit just above it.
 */
export function BottomBar() {
  const path = usePathname() ?? "/";
  const [scrollHidden, setScrollHidden] = useState(false);
  const [typing, setTyping] = useState(false);
  const [tools, setTools] = useState(false);
  const bar = useRef<HTMLElement>(null);
  const hidden = (scrollHidden || typing) && !tools;

  useEffect(() => {
    let last = window.scrollY;
    let frame = 0;
    function update() {
      frame = 0;
      const y = Math.max(window.scrollY, 0);
      const delta = y - last;
      if (y < ALWAYS_SHOWN_ABOVE) setScrollHidden(false);
      else if (delta > DOWN_AFTER) setScrollHidden(true);
      else if (delta < -UP_AFTER) setScrollHidden(false);
      if (Math.abs(delta) > UP_AFTER) last = y;
    }
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Focus moving from a field to the page's sticky action (tapping "Enviar" while typing) must
    // not bring the bar back: the action would jump up by the bar's height between pointer down
    // and up, and the tap would miss it.
    const inSticky = (t: EventTarget | null) =>
      t instanceof Element && t.closest("[data-sticky-actions]") !== null;
    let settle = 0;
    const onFocusIn = (e: FocusEvent) => {
      if (bar.current?.contains(e.target as Node)) {
        // A keyboard user (or focus returning from the palette) is on the bar: show it.
        window.clearTimeout(settle);
        setTyping(false);
        setScrollHidden(false);
      } else if (isEditable(e.target)) {
        window.clearTimeout(settle);
        setTyping(true);
      }
    };
    const onFocusOut = (e: FocusEvent) => {
      if (!isEditable(e.target) && !inSticky(e.target)) return;
      // Browsers that do not focus buttons on tap (Safari) report no `relatedTarget`, so the bar
      // also waits a moment: the tap that caused the blur is over by then.
      const next = e.relatedTarget;
      if (isEditable(next) || (inSticky(next) && isEditable(e.target))) return;
      window.clearTimeout(settle);
      settle = window.setTimeout(() => {
        // Done typing: the bar returns, even if focusing the field scrolled the page down.
        setTyping(false);
        setScrollHidden(false);
      }, SETTLE_MS);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("focusin", onFocusIn);
    document.addEventListener("focusout", onFocusOut);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("focusin", onFocusIn);
      document.removeEventListener("focusout", onFocusOut);
      window.clearTimeout(settle);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // A new page starts with the bar visible and the tools sheet closed.
  const [seenPath, setSeenPath] = useState(path);
  if (seenPath !== path) {
    setSeenPath(path);
    setScrollHidden(false);
    setTools(false);
  }

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.bottomBar = hidden ? "hidden" : "shown";
    return () => {
      delete root.dataset.bottomBar;
    };
  }, [hidden]);

  const toolsCurrent = TOOLS.some((t) => t.href !== ROUTES.tracker && isCurrent(path, t.href));

  return (
    <>
      <nav ref={bar} aria-label="Barra inferior" className={styles.bar} data-hidden={hidden}>
        <ul className={styles.list}>
          <li>
            <Link
              href={ROUTES.home}
              className={styles.item}
              aria-current={isCurrent(path, ROUTES.home) ? "page" : undefined}
            >
              <Item label="Inicio" icon={<HomeGlyph />} current={isCurrent(path, ROUTES.home)} />
            </Link>
          </li>
          <li>
            <Link
              href={ROUTES.industries}
              className={styles.item}
              aria-current={isCurrent(path, ROUTES.industries) ? "page" : undefined}
            >
              <Item
                label="Industrias"
                icon={<IndustriesGlyph />}
                current={isCurrent(path, ROUTES.industries)}
              />
            </Link>
          </li>
          <li>
            <button
              type="button"
              className={styles.item}
              aria-haspopup="dialog"
              aria-expanded={tools}
              data-current={toolsCurrent || undefined}
              onClick={() => setTools(true)}
            >
              <Item label="Herramientas" icon={<ToolsGlyph />} current={toolsCurrent} />
            </button>
          </li>
          <li>
            <Link
              href={ROUTES.tracker}
              className={styles.item}
              aria-current={isCurrent(path, ROUTES.tracker) ? "page" : undefined}
            >
              <Item
                label="Candidaturas"
                icon={<Glyph name="tracker" />}
                current={isCurrent(path, ROUTES.tracker)}
              />
            </Link>
          </li>
          <li>
            <button
              type="button"
              className={styles.item}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K"
              onClick={requestPalette}
            >
              <Item label="Buscar" icon={<Glyph name="search" />} current={false} />
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={tools} onClose={() => setTools(false)} title="Herramientas">
        <ul className={styles.tools}>
          {TOOLS.map((t) => (
            <li key={t.href}>
              <Link
                href={t.href}
                className={styles.tool}
                aria-current={isCurrent(path, t.href) ? "page" : undefined}
                onClick={() => setTools(false)}
              >
                <Glyph name={TOOL_ICONS[t.href]} className={styles.toolIcon} />
                <span className={styles.toolText}>
                  <span className={styles.toolTitle}>{t.label}</span>
                  <span className={styles.toolLine}>{t.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
