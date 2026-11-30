"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import styles from "./hero.module.css";

/** One rotation step. The brief fixes it at 2.5 s. */
export const ROTATE_MS = 2500;

/** How long the outgoing word stays mounted: its fade (see `word-out` in hero.module.css). */
const OUT_MS = 220;

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * One word as inline-block letters. A word is the unit that may wrap ("inteligencia artificial"
 * breaks between its two words, never inside one); each letter gets its place in the cascade as
 * `--i`, which the stylesheet turns into a 30 ms stagger. Spaces are plain text so `textContent`
 * stays the readable word.
 */
function Letters({ word }: { word: string }) {
  let n = 0;
  return word.split(" ").map((part, w) => (
    <span key={w}>
      {w > 0 ? " " : null}
      <span className={styles.part}>
        {[...part].map((ch, i) => (
          <span key={i} className={styles.ch} style={{ "--i": n++ } as CSSProperties}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  ));
}

/**
 * The hero h1: "Path te ayuda a construir tu carrera en" plus a rotating industry on its own
 * line. The accessible name is the full sentence with the first word (a visually hidden copy);
 * the rotator is `aria-hidden` decoration. The DOM holds only the current word and, for 220 ms
 * after a change, the outgoing one; the height of the tallest word is reserved by invisible
 * sizers (text from `data-word`, so they are not in the DOM text), so nothing below moves. On a
 * change the old word fades up, then the new letters rise one by one. Rotation pauses while the
 * pointer or the focus is inside the hero and while the tab is hidden; it never starts under
 * reduced motion (the server render and no-JS show the first word). There is no pause button:
 * see "WCAG 2.2.2 and moving content" in docs/decisions.md.
 */
export function HeroHeadline({
  words,
  titleId,
  children,
}: {
  words: readonly string[];
  titleId: string;
  /** The lead, rendered after the h1. */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  // `prev` is the word that is leaving, set only for the length of its fade.
  const [{ index, prev }, setStep] = useState<{ index: number; prev: number | null }>({
    index: 0,
    prev: null,
  });
  const [moved, setMoved] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Server and first client render assume reduced motion: no rotation.
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => true,
  );

  // Hover and focus anywhere in the hero (the entry list included) pause the headline.
  useEffect(() => {
    const scope = ref.current?.closest("section") ?? ref.current;
    if (!scope) return;
    const enter = () => setHovered(true);
    const leave = () => setHovered(false);
    const focusIn = () => setFocused(true);
    const focusOut = (e: FocusEvent) => {
      if (!scope.contains(e.relatedTarget as Node | null)) setFocused(false);
    };
    const visibility = () => setHidden(document.hidden);
    scope.addEventListener("pointerenter", enter);
    scope.addEventListener("pointerleave", leave);
    scope.addEventListener("focusin", focusIn);
    scope.addEventListener("focusout", focusOut);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      scope.removeEventListener("pointerenter", enter);
      scope.removeEventListener("pointerleave", leave);
      scope.removeEventListener("focusin", focusIn);
      scope.removeEventListener("focusout", focusOut);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  const running = !reduced && !hovered && !focused && !hidden && words.length > 1;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setStep((s) => ({ index: (s.index + 1) % words.length, prev: s.index }));
      setMoved(true);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [running, words.length]);

  // The outgoing word leaves the DOM once its fade is done.
  useEffect(() => {
    if (prev === null) return;
    const id = window.setTimeout(() => setStep((s) => ({ ...s, prev: null })), OUT_MS);
    return () => window.clearTimeout(id);
  }, [prev]);

  return (
    <>
      <h1 ref={ref} id={titleId} className={styles.title}>
        Path te ayuda a construir tu carrera en <span className={styles.srOnly}>{words[0]}</span>
        <span
          className={styles.rotator}
          aria-hidden="true"
          data-moved={moved || undefined}
          data-testid="hero-rotator"
        >
          {words.map((w) => (
            <span key={w} className={styles.sizer} data-word={w} />
          ))}
          {prev !== null ? (
            <span key={`out-${prev}`} className={styles.out}>
              {words[prev]}
            </span>
          ) : null}
          <span key={index} className={styles.word} data-active>
            <Letters word={words[index]!} />
          </span>
        </span>
      </h1>
      {children}
    </>
  );
}
