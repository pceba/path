import { INDUSTRIES } from "../../../content/catalog";
import { Hero } from "@/components/home/Hero";
import { HomeBackdrop, TonalBand } from "@/components/home/HomeBackdrop";
import { RouteSection } from "@/components/home/RouteSection";
import { CtaBand } from "@/components/marketing/Bands";
import { IndustryCard } from "@/components/marketing/IndustryCard";
import { LogoWall } from "@/components/marketing/LogoWall";
import { SectionHead } from "@/components/marketing/SectionHead";
import { ToolsBento } from "@/components/marketing/ToolsBento";
import { Reveal, ROUTES } from "@/components/ui";
import styles from "./home.module.css";

/**
 * Home v7 (docs/design/home-v7-plan.md, Phase 2): hero on the route backdrop, firms, the route,
 * industries, tools and the closing band. The home is a wide page, so the header lines up with
 * the hero's edge.
 */
export default function Home() {
  return (
    <div data-page-width="wide">
      <HomeBackdrop>
        <Hero />
      </HomeBackdrop>

      <div className={styles.wrap}>
        <LogoWall />
      </div>

      <TonalBand className={styles.band}>
        <RouteSection />
      </TonalBand>

      <div className={styles.wrap}>
        <section className={styles.block} aria-labelledby="industrias-titulo">
          <Reveal>
            <SectionHead
              eyebrow="Seis industrias"
              id="industrias-titulo"
              title="Una guía para cada puerta de entrada."
              link={{ href: ROUTES.industries, label: "Ver el mapa" }}
            />
          </Reveal>
          <ul className={styles.cards}>
            {[...INDUSTRIES]
              .sort((a, b) => Number(b.status === "live") - Number(a.status === "live"))
              .map((i, n) => (
                <Reveal as="li" key={i.slug} delay={(n % 3) * 70}>
                  <IndustryCard industry={i} />
                </Reveal>
              ))}
          </ul>
        </section>

        <section className={styles.block} aria-labelledby="herramientas-titulo">
          <Reveal>
            <SectionHead
              eyebrow="Herramientas"
              id="herramientas-titulo"
              title="Todo lo que necesitas para entrar, en un sitio."
              lead="La guía te dice cómo funciona cada industria. Las herramientas te ayudan a moverte."
            />
          </Reveal>
          <Reveal>
            <ToolsBento />
          </Reveal>
        </section>

        <div className={styles.block}>
          <Reveal>
            <CtaBand />
          </Reveal>
        </div>
      </div>
    </div>
  );
}
