import { ButtonLink } from "../ui/Button";
import { Eyebrow } from "../ui/Typography";
import { ROUTES } from "../ui/site-data";
import styles from "./bands.module.css";

/** Closing band: an inverse (dark) panel with one headline and the two main actions. */
export function CtaBand() {
  return (
    <section className={`inverse ${styles.band}`} aria-labelledby="cierre-titulo">
      <span className={styles.bandGlow} aria-hidden="true" />
      <Eyebrow>Empieza hoy</Eyebrow>
      <h2 id="cierre-titulo" className={styles.bandTitle}>
        Tu primer paso, sabiendo a dónde llevas el segundo.
      </h2>
      <div className={styles.bandActions}>
        <ButtonLink href={ROUTES.industries} size="lg" arrow>
          Explorar industrias
        </ButtonLink>
        <ButtonLink href={ROUTES.fit} size="lg" variant="secondary">
          Probar Encaje
        </ButtonLink>
      </div>
    </section>
  );
}
