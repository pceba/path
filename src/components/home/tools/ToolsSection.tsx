import { ToolPreview } from "./previews";
import { HOME_TOOLS } from "./tools-data";
import { ToolTabs } from "./ToolTabs";
import styles from "./tools.module.css";

/** Home section "Todo lo que necesitas para entrar": the tools as tabs, each with a live view. */
export function ToolsSection() {
  return (
    <section className={styles.section} aria-labelledby="herramientas-titulo">
      <header className={styles.head}>
        <h2 id="herramientas-titulo" className={styles.title}>
          Todo lo que necesitas para entrar
        </h2>
        <p className={styles.lead}>
          La guía te cuenta cómo funciona cada industria. Estas herramientas te ayudan a moverte:
          son gratis y funcionan sin cuenta.
        </p>
      </header>
      <ToolTabs tools={HOME_TOOLS.map((t) => ({ ...t, preview: <ToolPreview id={t.id} /> }))} />
    </section>
  );
}
