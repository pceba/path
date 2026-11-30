import { RoseShapes, type RoseVariant } from "./rose";
import styles from "./wordmark.module.css";

/**
 * The Path symbol: a compass rose with a teal north arm ("Path gives you north"). Flat colour
 * only. `default` is for the light page; `inverse` is for the ink panel (`.inverse`) and teal
 * surfaces. Decorative: the name next to it carries the label.
 */
export function PathSymbol({
  variant = "default",
  className,
}: {
  variant?: RoseVariant;
  className?: string;
}) {
  const cls = [styles.symbol, className].filter(Boolean).join(" ");
  return (
    <svg className={cls} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <RoseShapes variant={variant} />
    </svg>
  );
}
