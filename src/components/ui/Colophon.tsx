import type { ReactNode } from "react";
import styles from "./colophon.module.css";

/**
 * How a page with facts ends: one card with a row for each closing note (sources, who read them and
 * when, how to report a mistake, a legal line). The rows and the hairlines between them are the same
 * on every page; the notes inside bring no border of their own.
 *
 * `flush` when the parent already leaves the space above (a grid with a gap).
 */
export function Colophon({ children, flush = false }: { children: ReactNode; flush?: boolean }) {
  return <footer className={flush ? styles.flush : styles.colophon}>{children}</footer>;
}
