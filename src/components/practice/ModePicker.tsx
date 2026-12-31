"use client";

import Link from "next/link";
import {
  FAMILIES,
  getModeMeta,
  modesOf,
  type FamilyId,
  type ModeId,
} from "@/lib/practice/mode-meta";
import { Segmented } from "@/components/ui/Segmented";
import { Step } from "@/components/tool-steps/Steps";
import styles from "./practice.module.css";

/**
 * Choice of exercise, with the same "choose one" control as the provider: first the kind of
 * practice, then (for cases and technicals) which track. Once a session is running it is a
 * read-only summary, because changing the exercise mid-session would mix two rubrics.
 */
export function ModePicker({
  value,
  onChange,
  locked,
}: {
  value: ModeId;
  onChange: (id: ModeId) => void;
  locked?: boolean;
}) {
  const mode = getModeMeta(value);
  const cases = modesOf("caso");
  const technicals = modesOf("tecnicas");

  function pickFamily(family: FamilyId) {
    if (family === mode.family) return;
    // A family with one exercise maps straight to it; multi-mode families open on their first item.
    onChange((modesOf(family)[0] ?? mode).id);
  }

  return (
    <Step
      n={2}
      size="stack"
      title="Qué quieres practicar"
      titleId="modo-titulo"
      note="Un caso, preguntas técnicas o comportamiento."
    >
      {locked ? (
        <p className={styles.chosen}>
          <span className={styles.chosenLabel}>Sesión en curso</span>
          {mode.title}
        </p>
      ) : (
        <>
          <div className={styles.segWrap}>
            <Segmented
              label="Tipo de práctica"
              options={FAMILIES.map((f) => ({ value: f.id, label: f.label }))}
              value={mode.family}
              onChange={pickFamily}
            />
          </div>
          {mode.family === "caso" ? (
            <div className={styles.segWrap}>
              <Segmented
                label="Tipo de caso"
                options={cases.map((m) => ({ value: m.id, label: m.short }))}
                value={value}
                onChange={onChange}
              />
            </div>
          ) : null}
          {mode.family === "tecnicas" ? (
            <div className={styles.segWrap}>
              <Segmented
                label="Tipo de técnica"
                options={technicals.map((m) => ({ value: m.id, label: m.short }))}
                value={value}
                onChange={onChange}
              />
            </div>
          ) : null}
          <p className={styles.muted}>
            <strong>{mode.title}.</strong> {mode.summary}
          </p>
          <p className={styles.muted}>
            Para ver cómo es el proceso real: <Link href={mode.guide.href}>{mode.guide.label}</Link>
            .
          </p>
        </>
      )}
    </Step>
  );
}
