import type { ReactNode } from "react";
import type { NumericGradeResult } from "@/lib/exercises/simulators";
import styles from "./simulator.module.css";

/**
 * Form fields every industry simulator uses. Each one only draws: the simulator keeps the answers
 * and clears its "checked" flag in `onChange`, so the marks go away as soon as an answer changes.
 */

/** Undefined until the step is checked, so no field is marked before the user asks. */
function mark(checked: boolean, good: boolean): "good" | "bad" | undefined {
  return checked ? (good ? "good" : "bad") : undefined;
}

/** A figure with its unit, plus an optional explanation once it is graded. */
export function NumberField({
  id,
  label,
  unit,
  placeholder,
  grade,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  placeholder: string;
  grade: NumericGradeResult | null;
  hint?: { good: string; bad: string };
  value: string;
  onChange: (value: string) => void;
}) {
  const state = mark(grade !== null, Boolean(grade?.correct));
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.inputWrap} data-state={state}>
        <input
          id={id}
          className={styles.input}
          inputMode="decimal"
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className={styles.unit}>{unit}</span>
      </div>
      {hint && state ? (
        <p className={styles.fieldHint} data-state={state}>
          {hint[state]}
        </p>
      ) : null}
    </div>
  );
}

/** One question with a single right answer. Only the chosen option is marked. */
export function RadioQuestion<Id extends string>({
  name,
  legend,
  choices,
  checked,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  choices: readonly { id: Id; good: boolean; label: string }[];
  checked: boolean;
  value: string | null;
  onChange: (id: Id) => void;
}) {
  return (
    <fieldset className={styles.fieldset}>
      <legend>{legend}</legend>
      {choices.map((choice) => {
        const selected = value === choice.id;
        return (
          <label
            key={choice.id}
            className={styles.option}
            data-state={mark(checked && selected, choice.good)}
          >
            <input
              type="radio"
              name={name}
              checked={selected}
              onChange={() => onChange(choice.id)}
            />
            <span>{choice.label}</span>
          </label>
        );
      })}
    </fieldset>
  );
}

/** A drop-down with one right `answer`; the options are its children. */
export function SelectField({
  id,
  label,
  answer,
  checked,
  value,
  onChange,
  children,
}: {
  id: string;
  label: string;
  answer: string;
  checked: boolean;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className={styles.selectField}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <select
        id={id}
        className={styles.select}
        value={value}
        data-state={mark(checked, value === answer)}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
    </div>
  );
}
