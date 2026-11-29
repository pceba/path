"use client";

import {
  cloneElement,
  useEffect,
  useId,
  useState,
  type FocusEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import styles from "./tooltip.module.css";

/**
 * Short hint for an icon button or an abbreviation. Opens on hover and on keyboard focus, closes
 * on Escape (the page keeps its focus), and is linked to the trigger with `aria-describedby`.
 * `children` must be one focusable element. Never put essential information or links in a
 * tooltip: it is invisible on touch screens.
 */
export function Tooltip({
  content,
  children,
}: {
  content: ReactNode;
  children: ReactElement<{ "aria-describedby"?: string }>;
}) {
  const id = useId();
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const open = (hover || focus) && !dismissed;

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDismissed(true);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  function leave() {
    setHover(false);
    setDismissed(false);
  }

  return (
    <span
      className={styles.wrap}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={leave}
      onFocus={() => setFocus(true)}
      onBlur={(e: FocusEvent) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setFocus(false);
          setDismissed(false);
        }
      }}
    >
      {cloneElement(children, { "aria-describedby": id })}
      <span role="tooltip" id={id} className={styles.tip} data-open={open}>
        {content}
      </span>
    </span>
  );
}
