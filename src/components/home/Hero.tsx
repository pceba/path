import Image from "next/image";
import { ButtonLink } from "@/components/ui/Button";
import { PathSymbol } from "@/components/ui/PathSymbol";
import { ROUTES } from "@/components/ui/site-data";
import skyline from "../../../public/photos/portada/madrid.webp";
import { HeroHeadline } from "./HeroHeadline";
import { HERO_WORDS } from "./sectors";
import styles from "./hero.module.css";

/*
 * The route of the scene, in a 1240 x 657 box: it comes in from the left edge of the window (hence
 * the negative x), passes under the text, goes behind the towers and ends at the Path star.
 */
const ROUTE =
  "M-900 560C-600 640 -260 534 -10 596C120 628 330 640 470 588S668 440 742 300 862 118 968 112";

/**
 * Home hero: one sentence, one line and two actions, beside the Madrid towers in the brand green
 * (docs/decisions.md 016). No figures here. The picture and the route are decoration.
 */
export function Hero({ titleId = "titular" }: { titleId?: string }) {
  return (
    <section className={styles.hero} aria-labelledby={titleId}>
      <div className={styles.text}>
        <HeroHeadline words={HERO_WORDS} titleId={titleId}>
          <p className={styles.lead}>
            Entiende el sector, prepara las entrevistas y encuentra por dónde empezar.
          </p>
          <div className={styles.actions}>
            <ButtonLink href={ROUTES.industries} size="lg" arrow>
              Elegir industria
            </ButtonLink>
            <ButtonLink href={ROUTES.cvReview} size="lg" variant="ghost">
              Revisar mi CV
            </ButtonLink>
          </div>
        </HeroHeadline>
      </div>

      <div className={styles.scene} aria-hidden="true" data-testid="hero-scene">
        <svg
          className={styles.wideRoute}
          viewBox="0 0 1240 657"
          aria-hidden="true"
          focusable="false"
        >
          <path d={ROUTE} />
          <circle cx="470" cy="588" r="7" />
          <circle cx="742" cy="300" r="7" />
        </svg>
        <svg
          className={styles.narrowRoute}
          viewBox="0 0 375 300"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M-5 96C60 118 120 20 190 34S238 58 262 46" />
        </svg>
        <Image
          src={skyline}
          alt=""
          className={styles.skyline}
          sizes="(min-width: 56rem) 60vw, 100vw"
          preload
        />
        <PathSymbol className={styles.star} />
      </div>
    </section>
  );
}
