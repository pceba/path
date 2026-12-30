import {
  Children,
  cloneElement,
  isValidElement,
  type AriaAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";
import styles from "./form.module.css";

type ControlProps = {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: AriaAttributes["aria-invalid"];
};

function mergeDescribedBy(existing: string | undefined, ids: string[]): string | undefined {
  const tokens = [...(existing?.split(/\s+/).filter(Boolean) ?? []), ...ids];
  if (tokens.length === 0) return undefined;
  return Array.from(new Set(tokens)).join(" ");
}

/** Label + control + optional error and hint, stacked. The control must carry the same `id`. */
export function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  children: ReactNode;
}) {
  const autoDescribedBy: string[] = [];
  if (error) autoDescribedBy.push(`${id}-error`);
  if (hint) autoDescribedBy.push(`${id}-hint`);

  const controls = Children.map(children, (child) => {
    if (!isValidElement<ControlProps>(child) || child.props.id !== id) return child;

    const patch: Partial<ControlProps> = {};
    const describedBy = mergeDescribedBy(child.props["aria-describedby"], autoDescribedBy);
    if (describedBy !== undefined && describedBy !== child.props["aria-describedby"]) {
      patch["aria-describedby"] = describedBy;
    }
    if (child.props["aria-invalid"] === undefined && error) {
      patch["aria-invalid"] = true;
    }
    return Object.keys(patch).length > 0 ? cloneElement(child, patch) : child;
  });

  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      {controls}
      {error ? (
        <p className={styles.error} id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p className={styles.hint} id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Text-like input; also styles `type="file"` (pill chooser button). */
export function Input(
  props: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> },
) {
  return <input {...props} className={styles.input} />;
}

/** Checkbox with its label as a single 44 px tap row. */
export function Checkbox({
  children,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & { children: ReactNode }) {
  return (
    <label className={styles.check}>
      <input type="checkbox" {...rest} />
      <span>{children}</span>
    </label>
  );
}

/** Grouped fields with a visible legend. */
export function Fieldset({ legend, children }: { legend: ReactNode; children: ReactNode }) {
  return (
    <fieldset className={styles.fieldset}>
      <legend className={styles.legend}>{legend}</legend>
      {children}
    </fieldset>
  );
}

/** Form feedback. "alert" interrupts screen readers; "status" is polite. */
export function Notice({
  tone = "status",
  children,
}: {
  tone?: "status" | "alert";
  children: ReactNode;
}) {
  return (
    <p role={tone} className={`${styles.notice} ${tone === "alert" ? styles.alert : ""}`}>
      {children}
    </p>
  );
}

/** A bordered panel that holds one form or one group of account actions. */
export function Panel({
  title,
  tone,
  children,
}: {
  title?: ReactNode;
  tone?: "danger";
  children: ReactNode;
}) {
  return (
    <section className={`${styles.panel} ${tone === "danger" ? styles.danger : ""}`}>
      {title ? <h2 className={styles.panelTitle}>{title}</h2> : null}
      {children}
    </section>
  );
}
