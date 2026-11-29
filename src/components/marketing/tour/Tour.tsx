"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "../../ui/Button";
import { Segmented } from "../../ui/Segmented";
import { WindowFrame } from "../../ui/WindowFrame";
import styles from "./tour.module.css";

export type TourStep = {
  id: string;
  /** Short name in the step picker ("Encaje"). */
  label: string;
  /** Address shown in the window frame, e.g. `path.app/encaje`. */
  address: string;
  text: string;
  href: string;
  cta: string;
  /** Server-rendered read-only render of the tool for this step. */
  panel: ReactNode;
};

/**
 * Four-step tour (Empezar, Diagnóstico, Encaje, Candidaturas). Every step is a real render of the
 * tool in the HTML already; this component only chooses which one is visible. Keyboard: the step
 * picker is a radio group (arrows, Home, End) and "Anterior" / "Siguiente" are plain buttons.
 *
 * Auto-advance is a CSS animation on the progress bar (`animationend` moves to the next step):
 * it only runs while the tour is on screen, pauses on hover and keyboard focus, has its own
 * pause button, stops for good after any manual choice or at the last step, and does not exist
 * under `prefers-reduced-motion` (no animation, so no event).
 */
export function Tour({ steps, label }: { steps: TourStep[]; label: string }) {
  const [index, setIndex] = useState(0);
  const [auto, setAuto] = useState(true);
  const [held, setHeld] = useState(false);
  const [visible, setVisible] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), {
      threshold: 0.35,
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const last = steps.length - 1;
  const go = (next: number) => {
    setAuto(false);
    setIndex((next + steps.length) % steps.length);
  };
  const running = auto && visible && !held;
  const step = steps[index]!;

  return (
    <div
      ref={root}
      className={styles.tour}
      data-run={auto || undefined}
      data-paused={!running || undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setHeld(true)}
      onPointerLeave={(e) => e.pointerType === "mouse" && setHeld(false)}
      // Keyboard focus pauses the cycle; a mouse click on a button must not freeze it for good.
      onFocus={(e) => e.target.matches(":focus-visible") && setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className={styles.controls}>
        <div className={styles.picker}>
          <Segmented
            label={label}
            value={step.id}
            onChange={(id) => go(steps.findIndex((s) => s.id === id))}
            options={steps.map((s, n) => ({ value: s.id, label: `${n + 1}. ${s.label}` }))}
          />
        </div>
        <div className={styles.arrows}>
          <Button variant="ghost" onClick={() => go(index - 1)}>
            Anterior
          </Button>
          <Button variant="ghost" onClick={() => go(index + 1)}>
            Siguiente
          </Button>
          {auto ? (
            <span className={styles.pause}>
              <Button variant="ghost" onClick={() => setAuto(false)}>
                Pausar recorrido
              </Button>
            </span>
          ) : null}
        </div>
      </div>

      <span className={styles.bar} aria-hidden="true">
        <i
          key={`${step.id}-${auto}`}
          onAnimationEnd={() => (index === last ? setAuto(false) : setIndex(index + 1))}
        />
      </span>

      <div className={styles.stage}>
        {steps.map((s, n) => (
          <div
            key={s.id}
            role="group"
            aria-roledescription="paso"
            aria-label={`${n + 1} de ${steps.length}: ${s.label}`}
            className={styles.panel}
            data-active={n === index || undefined}
            inert={n !== index}
          >
            <WindowFrame address={s.address}>{s.panel}</WindowFrame>
            <div className={styles.caption}>
              <p className={styles.text}>{s.text}</p>
              <Link href={s.href} className={styles.link}>
                {s.cta} <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
