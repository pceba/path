"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import styles from "./hero.module.css";

/** One rotation step. The brief fixes it at 2.5 s. */
export const ROTATE_MS = 2500;

const REDUCED = "(prefers-reduced-motion: reduce)";

function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * The hero h1: "Quiero centrar mi carrera en" plus a rotating industry. The accessible name is
 * the full sentence with the first word (a visually hidden copy); the rotating stack is
 * `aria-hidden` decoration. All words sit in one grid cell, so the h1 keeps the height of the
 * tallest one and nothing below it moves. Rotation pauses while the pointer or the focus is
 * inside the hero, while the tab is hidden, and when the visitor presses "Pausar"; it never
 * starts under reduced motion (the server render and no-JS show the first word).
 */
export function HeroHeadline({
  words,
  titleId,
  children,
}: {
  words: readonly string[];
  titleId: string;
  /** The lead, rendered between the h1 and the pause control. */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  const [index, setIndex] = useState(0);
  const [moved, setMoved] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [paused, setPaused] = useState(false);
  const [hidden, setHidden] = useState(false);
  // Server and first client render assume reduced motion: no rotation, no control.
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => true,
  );

  // Hover and focus anywhere in the hero (the tiles included) pause the headline.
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

  const running = !reduced && !hovered && !focused && !paused && !hidden && words.length > 1;

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % words.length);
      setMoved(true);
    }, ROTATE_MS);
    return () => window.clearInterval(id);
  }, [running, words.length]);

  return (
    <>
      <h1 ref={ref} id={titleId} className={styles.title}>
        Quiero centrar mi carrera en <span className={styles.srOnly}>{words[0]}</span>
        <span
          className={styles.rotator}
          aria-hidden="true"
          data-moved={moved || undefined}
          data-testid="hero-rotator"
        >
          {words.map((w, i) => (
            <span key={w} className={styles.word} data-active={i === index || undefined}>
              {w}
            </span>
          ))}
        </span>
      </h1>
      {children}
      {reduced ? null : (
        <button type="button" className={styles.pause} onClick={() => setPaused((p) => !p)}>
          {paused ? "Reanudar el titular" : "Pausar el titular"}
        </button>
      )}
    </>
  );
}
