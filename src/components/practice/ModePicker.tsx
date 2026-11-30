"use client";

import Link from "next/link";
import { FAMILIES, getMode, modesOf, type FamilyId, type ModeId } from "@/lib/practice/modes";
import { Segmented } from "@/components/ui";
import { Step } from "@/components/tool-steps/Steps";
import styles from "./practice.module.css";

/**
 * Choice of exercise, with the same "choose one" control as the provider: first the kind of
 * practice, then (for cases) which case. Once a session is running it is a read-only summary,
 * because changing the exercise mid-session would mix two rubrics.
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
  const mode = getMode(value);
  const cases = modesOf("caso");

  function pickFamily(family: FamilyId) {
    if (family === mode.family) return;
    // A family with one exercise maps straight to it; "caso" opens on the free case.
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
