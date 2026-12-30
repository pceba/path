import { Suspense } from "react";
import { AccountDeletedNotice } from "@/components/home/AccountDeletedNotice";
import { ClosingScene } from "@/components/home/ClosingScene";
import { Hero } from "@/components/home/Hero";
import { PromisesSection } from "@/components/home/PromisesSection";
import { RouteTrail } from "@/components/home/RouteTrail";
import { SectorsSection } from "@/components/home/SectorsSection";
import { StagesSection } from "@/components/home/StagesSection";
import { LogoWall } from "@/components/marketing/LogoWall";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo/structured-data";
import styles from "./home.module.css";

/**
 * Home: one route from the first screen to the last (docs/decisions.md 016). The hero opens it, the
 * trail runs through the stages and the promises, and the closing scene ends it at the star. The
 * home is a wide page, so the header lines up with the hero's edge.
 */
export default function Home() {
  return (
    <div data-page-width="wide" className={styles.home}>
      <JsonLd data={organizationJsonLd()} />
      <JsonLd data={websiteJsonLd()} />
      <Suspense fallback={null}>
        <AccountDeletedNotice />
      </Suspense>
      <Hero />
      <div className={styles.wrap}>
        <LogoWall />
      </div>
      <div className={`${styles.wrap} ${styles.block}`}>
        <SectorsSection />
      </div>
      <RouteTrail>
        <div className={styles.wrap}>
          <StagesSection />
        </div>
        <div className={`${styles.wrap} ${styles.block}`}>
          <PromisesSection />
        </div>
      </RouteTrail>
      <ClosingScene />
    </div>
  );
}
