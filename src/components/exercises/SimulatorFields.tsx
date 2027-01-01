import type { ReactNode } from "react";
import { Icon } from "@/components/icons";
import type { NumericGradeResult } from "@/lib/exercises/simulators";
import styles from "./simulator.module.css";

/**
 * Form fields every industry simulator uses. Each one only draws: the simulator keeps the answers
 * and clears its "checked" flag in `onChange`, so the marks go away as soon as an answer changes.
 */

type FieldState = "good" | "bad";

/** Undefined until the step is checked, so no field is marked before the user asks. */
function mark(checked: boolean, good: boolean): FieldState | undefined {
  return checked ? (good ? "good" : "bad") : undefined;
}

function FieldStatus({ id, state, text }: { id: string; state: FieldState; text: string }) {
  return (
    <p id={id} className={styles.fieldStatus} data-state={state}>
      <Icon
        name={state === "good" ? "success" : "danger"}
        size={14}
        className={styles.fieldStatusIcon}
      />
      <span>{text}</span>
    </p>
  );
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
  const statusId = `${id}-status`;
  const statusText = state
    ? (hint?.[state] ?? (state === "good" ? "Correcto" : "Revisa este campo"))
    : null;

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
          aria-invalid={state === "bad" ? true : undefined}
          aria-describedby={state ? statusId : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        <span className={styles.unit}>{unit}</span>
      </div>
      {state && statusText ? <FieldStatus id={statusId} state={state} text={statusText} /> : null}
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
  const selectedChoice = choices.find((choice) => choice.id === value);
  const state = mark(checked, Boolean(selectedChoice?.good));
  const statusId = `${name}-status`;

  return (
    <fieldset
      role="radiogroup"
      className={styles.fieldset}
      aria-invalid={state === "bad" ? true : undefined}
      aria-describedby={state ? statusId : undefined}
    >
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
      {state ? (
        <FieldStatus
          id={statusId}
          state={state}
          text={
            state === "good"
              ? "Correcto"
              : value === null
                ? "Selecciona una opción"
                : "Revisa este campo"
          }
        />
      ) : null}
    </fieldset>
  );
}

/** One multi-select question where each option is marked after grading. */
export function CheckboxQuestion<Id extends string>({
  id,
  legend,
  choices,
  checked,
  values,
  onToggle,
  statusText,
}: {
  id: string;
  legend: string;
  choices: readonly { id: Id; good: boolean; label: string }[];
  checked: boolean;
  values: readonly string[];
  onToggle: (id: Id) => void;
  statusText?: { good: string; bad: string };
}) {
  const groupGood = choices.every((choice) => values.includes(choice.id) === choice.good);
  const groupState = mark(checked, groupGood);
  const statusId = `${id}-status`;

  return (
    <fieldset className={styles.fieldset} aria-describedby={groupState ? statusId : undefined}>
      <legend>{legend}</legend>
      {choices.map((choice) => {
        const selected = values.includes(choice.id);
        const state: FieldState | undefined = checked
          ? selected
            ? choice.good
              ? "good"
              : "bad"
            : choice.good
              ? "bad"
              : undefined
          : undefined;
        return (
          <label key={choice.id} className={styles.option} data-state={state}>
            <input
              type="checkbox"
              checked={selected}
              aria-invalid={state === "bad" ? true : undefined}
              onChange={() => onToggle(choice.id)}
            />
            <span className={styles.optionContent}>
              <span>{choice.label}</span>
              {state ? (
                <span className={styles.optionCue} data-state={state}>
                  <Icon
                    name={state === "good" ? "success" : "danger"}
                    size={14}
                    className={styles.fieldStatusIcon}
                  />
                  <span>
                    {state === "good" ? "Correcto" : selected ? "No incluir" : "Falta marcar"}
                  </span>
                </span>
              ) : null}
            </span>
          </label>
        );
      })}
      {groupState ? (
        <FieldStatus
          id={statusId}
          state={groupState}
          text={
            statusText?.[groupState] ??
            (groupState === "good" ? "Correcto" : "Revisa las opciones marcadas y las que faltan")
          }
        />
      ) : null}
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
  const state = mark(checked, value === answer);
  const statusId = `${id}-status`;

  return (
    <div className={styles.selectField}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <select
        id={id}
        className={styles.select}
        value={value}
        data-state={state}
        aria-invalid={state === "bad" ? true : undefined}
        aria-describedby={state ? statusId : undefined}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      {state ? (
        <FieldStatus
          id={statusId}
          state={state}
          text={state === "good" ? "Correcto" : "Revisa este campo"}
        />
      ) : null}
    </div>
  );
}
