"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { iconGlyph, type IconName } from "../icons";
import { currentLink, inPillar, linksOf, resolvePillars } from "../nav/nav-menus";
import { requestPalette } from "../nav/palette-events";
import { Sheet } from "./Sheet";
import styles from "./bottom-bar.module.css";

/** The four pillars of the main menu: each button opens a sheet with that pillar's links. */
const PILLARS = resolvePillars();

/** Scroll distance (px) before the bar reacts, so a jittery thumb does not make it flicker. */
const DOWN_AFTER = 12;
const UP_AFTER = 6;
/** How long the bar waits to come back after a field loses focus (see `onFocusOut`). */
const SETTLE_MS = 250;
/** The bar never hides in the first screenful. */
const ALWAYS_SHOWN_ABOVE = 96;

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

const SearchGlyph = () => <Glyph name="search" />;
const IndustriesGlyph = () => (
  <svg viewBox="0 0 24 24" width={24} height={24} fill="none" stroke="currentColor" aria-hidden>
    <rect x="4" y="4" width="7" height="7" rx="1.5" strokeWidth="1.5" />
    <rect x="13" y="4" width="7" height="7" rx="1.5" strokeWidth="1.5" />
    <rect x="4" y="13" width="7" height="7" rx="1.5" strokeWidth="1.5" />
    <rect x="13" y="13" width="7" height="7" rx="1.5" strokeWidth="1.5" />
  </svg>
);
/** One glyph per pillar. Industries has its own four-square mark; the rest come from the icon set. */
const PILLAR_GLYPH: Record<(typeof PILLARS)[number]["id"], () => ReactNode> = {
  industrias: IndustriesGlyph,
  preparacion: () => <Glyph name="type-guide" />,
  oportunidades: () => <Glyph name="offers" />,
  comunidad: () => <Glyph name="type-community" />,
};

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
 * Phone bar (< 768 px): the four pillars (each opens a sheet with its links) and Buscar.
 * It hides while the page scrolls down and returns on scroll up, never covers a focused field
 * (it steps aside while you type) and pads for the home indicator with `env(safe-area-inset-*)`.
 * It publishes its state on `<html data-bottom-bar>` so `StickyActions` can sit just above it.
 */
export function BottomBar() {
  const path = usePathname() ?? "/";
  const [scrollHidden, setScrollHidden] = useState(false);
  const [typing, setTyping] = useState(false);
  // The open pillar's sheet, and the last one shown so its content stays while the sheet leaves.
  const [active, setActive] = useState<string | null>(null);
  const [shown, setShown] = useState<string>(PILLARS[0]!.id);
  const bar = useRef<HTMLElement>(null);
  const hidden = (scrollHidden || typing) && active === null;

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
    setActive(null);
  }

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.bottomBar = hidden ? "hidden" : "shown";
    return () => {
      delete root.dataset.bottomBar;
    };
  }, [hidden]);

  const pillar = PILLARS.find((p) => p.id === (active ?? shown)) ?? PILLARS[0]!;
  const current = currentLink(pillar, path);

  return (
    <>
      <nav ref={bar} aria-label="Barra inferior" className={styles.bar} data-hidden={hidden}>
        <ul className={styles.list}>
          {PILLARS.map((p) => {
            const PillarGlyph = PILLAR_GLYPH[p.id];
            const here = inPillar(p, path);
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className={styles.item}
                  aria-haspopup="dialog"
                  aria-expanded={active === p.id}
                  data-current={here || undefined}
                  onClick={() => {
                    setShown(p.id);
                    setActive(p.id);
                  }}
                >
                  <Item label={p.label} icon={<PillarGlyph />} current={here} />
                </button>
              </li>
            );
          })}
          <li>
            <button
              type="button"
              className={styles.item}
              aria-haspopup="dialog"
              aria-keyshortcuts="Control+K Meta+K"
              onClick={requestPalette}
            >
              <Item label="Buscar" icon={<SearchGlyph />} current={false} />
            </button>
          </li>
        </ul>
      </nav>

      <Sheet open={active !== null} onClose={() => setActive(null)} title={pillar.label}>
        <ul className={styles.tools}>
          {linksOf(pillar).map((l) => (
            <li key={`${l.href}|${l.label}`}>
              <Link
                href={l.href}
                className={styles.tool}
                aria-current={current === l ? "page" : undefined}
                onClick={() => setActive(null)}
              >
                <span className={styles.toolText}>
                  <span className={styles.toolTitle}>{l.label}</span>
                  <span className={styles.toolLine}>{l.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Sheet>
    </>
  );
}
