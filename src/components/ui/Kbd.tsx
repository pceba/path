import type { ReactNode } from "react";
import styles from "./kbd.module.css";

/** A keyboard key (`⌘K`, `Esc`). Mono, in a small keycap. Write the symbol, not a sentence. */
export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className={styles.kbd}>{children}</kbd>;
}
