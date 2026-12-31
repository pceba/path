import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { PathSymbol } from "@/components/ui/PathSymbol";
import { ROUTES } from "@/components/ui/site-data";
import library from "../../../public/photos/capitulos/perfiles.webp";
import styles from "./closing.module.css";

/** The end of the route: the reading room at night, the star and the two first steps. */
export function ClosingScene() {
  return (
    <section className={`inverse ${styles.scene}`} aria-labelledby="cierre-titulo">
      <Image src={library} alt="" className={styles.photo} sizes="100vw" />
      <div className={styles.text}>
        <PathSymbol variant="inverse" className={styles.star} />
        <h2 id="cierre-titulo" className={styles.title}>
          Tu primer paso, sabiendo a dónde llevas el segundo
        </h2>
        <div className={styles.actions}>
          <ButtonLink href={ROUTES.industries} size="lg" variant="support" arrow>
            Elegir industria
          </ButtonLink>
          <ButtonLink href={ROUTES.diagnostic} size="lg" variant="ghost">
            Hacer el diagnóstico
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
