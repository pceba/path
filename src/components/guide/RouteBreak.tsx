import styles from "./route-break.module.css";

/**
 * Section break drawn as the route line: a dotted rule that ends in a teal dot. Decorative
 * (`aria-hidden`). Local stand-in until P1's shared `RouteDivider` primitive lands; swap it then.
 */
export function RouteBreak() {
  return <div className={styles.route} aria-hidden="true" />;
}
