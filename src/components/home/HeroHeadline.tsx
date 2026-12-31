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
const ROTATE_MS = 2500;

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

/** Names this long are set smaller, so they stay on one line (see hero.module.css). */
const long = (word: string) => word.length > 16 || undefined;

/**
 * The hero h1: "Tu carrera en … empieza aquí", with a rotating industry on its own line.
 * The accessible name is the full sentence with the first word (a visually hidden copy); the rotator is `aria-hidden` decoration. The DOM holds only the current word and, for 220 ms
 * after a change, the outgoing one; the height of the tallest word is reserved by invisible
 * sizers (text from `data-word`, so they are not in the DOM text), so nothing below moves. On a
 * change the old word fades up, then the new letters rise one by one. Rotation pauses while the
 * pointer or the focus is inside the hero, while the tab is hidden, or when toggled via the
 * persistent pause button; it never starts under reduced motion (the server render and no-JS show
 * the first word). See "WCAG 2.2.2 and moving content" in docs/decisions.md.
 */
export function HeroHeadline({
  words,
  titleId,
  children,
}: {
  words: readonly string[];
  titleId: string;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  // `prev` is the word that is leaving, set only for the length of its fade.
  const [{ index, prev }, setStep] = useState<{ index: number; prev: number | null }>({
    index: 0,
    prev: null,
  });
  const [moved, setMoved] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Server and first client render assume reduced motion: no rotation.
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => true,
  );

  // Hover and focus anywhere in the hero pause the headline.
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

  const running = !userPaused && !reduced && !hovered && !focused && !hidden && words.length > 1;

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
        Tu carrera en <span className="sr-only">{words[0]}</span>
        <span
          className={styles.rotator}
          aria-hidden="true"
          data-moved={moved || undefined}
          data-testid="hero-rotator"
        >
          {words.map((w) => (
            <span key={w} className={styles.sizer} data-word={w} data-long={long(w)} />
          ))}
          {prev !== null ? (
            <span key={`out-${prev}`} className={styles.out} data-long={long(words[prev]!)}>
              {words[prev]}
            </span>
          ) : null}
          <span key={index} className={styles.word} data-long={long(words[index]!)} data-active>
            <Letters word={words[index]!} />
          </span>
        </span>{" "}
        empieza aquí
      </h1>
      {children}
      {words.length > 1 ? (
        <span className={styles.pauseWrap}>
          <button
            type="button"
            className={styles.pauseToggle}
            aria-pressed={userPaused}
            onClick={() => setUserPaused((value) => !value)}
          >
            <svg
              className={styles.pauseIcon}
              viewBox="0 0 16 16"
              aria-hidden="true"
              focusable="false"
            >
              {userPaused ? (
                <path
                  d="M4.25 2.75a.75.75 0 0 1 1.13-.65l8.25 5.25a.75.75 0 0 1 0 1.3l-8.25 5.25a.75.75 0 0 1-1.13-.65V2.75Z"
                  fill="currentColor"
                />
              ) : (
                <>
                  <rect x="3.5" y="2.5" width="3" height="11" rx="0.75" fill="currentColor" />
                  <rect x="9.5" y="2.5" width="3" height="11" rx="0.75" fill="currentColor" />
                </>
              )}
            </svg>
            {userPaused ? "Reanudar el titular" : "Pausar el titular"}
          </button>
        </span>
      ) : null}
    </>
  );
}
