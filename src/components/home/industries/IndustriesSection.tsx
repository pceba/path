import { FoldedMap } from "./FoldedMap";
import styles from "./industries.module.css";

/**
 * Home section "Industrias": the guides as a folded paper map, one fold per industry of the
 * catalogue (see `FoldedMap`). The notes and photos in `notes.ts` stay for `/industrias`.
 */
export function IndustriesSection() {
  return (
    <section className={styles.section} aria-labelledby="industrias-titulo">
      <header className={styles.head}>
        <h2 id="industrias-titulo" className={styles.title}>
          Una guía detallada por cada industria
        </h2>
        <p className={styles.lead}>
          Escritas a mano y con fuentes: cómo funciona cada industria, quién contrata en España y
          cuándo abre sus procesos.
        </p>
      </header>
      <FoldedMap />
    </section>
  );
}
