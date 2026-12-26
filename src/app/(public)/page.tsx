import { Hero } from "@/components/home/Hero";
import { HomeBackdrop, TonalBand } from "@/components/home/HomeBackdrop";
import { IndustriesSection } from "@/components/home/industries/IndustriesSection";
import { RouteSection } from "@/components/home/RouteSection";
import { ToolsSection } from "@/components/home/tools/ToolsSection";
import { CtaBand } from "@/components/marketing/Bands";
import { LogoWall } from "@/components/marketing/LogoWall";
import { JsonLd } from "@/components/seo/JsonLd";
import { Reveal } from "@/components/ui";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import styles from "./home.module.css";

/**
 * Home: hero with the relief, firms, the route, industries, tools and the closing band, all on
 * one backdrop whose dashed lines run the whole length of the page. The home is a wide page, so
 * the header lines up with the hero's edge.
 */
export default function Home() {
  return (
    <div data-page-width="wide">
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <HomeBackdrop>
        <Hero />

        <div className={styles.wrap}>
          <LogoWall />
        </div>

        <TonalBand className={styles.band}>
          <RouteSection />
        </TonalBand>

        <div className={styles.wrap}>
          <div className={styles.block}>
            <IndustriesSection />
          </div>
        </div>

        <TonalBand className={styles.toolsBand}>
          <div className={styles.wrap}>
            <ToolsSection />
          </div>
        </TonalBand>

        <div className={styles.wrap}>
          <div className={styles.closing}>
            <Reveal>
              <CtaBand />
            </Reveal>
          </div>
        </div>
      </HomeBackdrop>
    </div>
  );
}
