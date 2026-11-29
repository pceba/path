import { INDUSTRIES } from "../../../content/catalog";
import { CtaBand, StatsStrip, TrustRow } from "@/components/marketing/Bands";
import {
  Demo,
  DemoBoard,
  DemoCalendarRow,
  DemoEncaje,
  DemoOnboarding,
  DemoRanking,
} from "@/components/marketing/demos";
import { IndustryCard } from "@/components/marketing/IndustryCard";
import { LogoWall } from "@/components/marketing/LogoWall";
import { SectionHead } from "@/components/marketing/SectionHead";
import { Tour, type TourStep } from "@/components/marketing/tour/Tour";
import { ToolsBento } from "@/components/marketing/ToolsBento";
import { WeekCard } from "@/components/week/WeekCard";
import { TryFit } from "@/components/marketing/TryFit";
import { ButtonLink, PageHeader, Reveal, ROUTES, WindowFrame } from "@/components/ui";
import styles from "./home.module.css";

/** The tour: each panel is a read-only render of the real tool with fictional data. */
const TOUR: TourStep[] = [
  {
    id: "empezar",
    label: "Empezar",
    address: "path.app/empezar",
    text: "Un camino de cuatro pasos para arrancar. Marcamos lo que detectamos en este navegador; lo demás lo marcas tú.",
    href: ROUTES.start,
    cta: "Empezar",
    panel: (
      <Demo>
        <DemoOnboarding />
      </Demo>
    ),
  },
  {
    id: "diagnostico",
    label: "Diagnóstico",
    address: "path.app/diagnostico",
    text: "¿Qué industria encaja contigo? Unas preguntas y una primera idea, sin cuenta.",
    href: ROUTES.diagnostic,
    cta: "Hacer el diagnóstico",
    panel: (
      <Demo>
        <DemoRanking />
      </Demo>
    ),
  },
  {
    id: "encaje",
    label: "Encaje",
    address: "path.app/encaje",
    text: "Tu CV se analiza en tu navegador y no se sube a ningún sitio.",
    href: ROUTES.fit,
    cta: "Probar Encaje",
    panel: (
      <Demo>
        <DemoEncaje />
      </Demo>
    ),
  },
  {
    id: "candidaturas",
    label: "Candidaturas",
    address: "path.app/candidaturas",
    text: "Un tablero para seguir cada solicitud, con fechas límite y notas.",
    href: ROUTES.tracker,
    cta: "Abrir Candidaturas",
    panel: (
      <Demo>
        <DemoBoard />
        <DemoCalendarRow />
      </Demo>
    ),
  },
];

export default function Home() {
  return (
    <>
      <section className={styles.hero} aria-labelledby="titular">
        <PageHeader
          size="hero"
          align="center"
          titleId="titular"
          title="Empieza tu carrera sabiendo lo que te espera."
          lead="Una guía escrita a mano para seis industrias, y las herramientas para entrar: encaje, candidaturas y ofertas."
          actions={
            <>
              <ButtonLink href={ROUTES.industries} size="lg" arrow>
                Explorar industrias
              </ButtonLink>
              <ButtonLink href={ROUTES.fit} size="lg" variant="secondary">
                Probar Encaje
              </ButtonLink>
            </>
          }
        >
          <p className={styles.mono}>Gratis, de código abierto y sin rastreo</p>
        </PageHeader>
        <div className={styles.showcase}>
          {/* Scroll-linked where `animation-timeline` exists; a flat, static window elsewhere. */}
          <div className={styles.heroWindow}>
            <WindowFrame address="path.app/encaje">
              <Demo>
                <DemoEncaje />
              </Demo>
            </WindowFrame>
          </div>
        </div>
      </section>

      <div className={styles.wrap}>
        {/* Returning visitors only (any data in this browser); renders nothing for everyone else. */}
        <WeekCard variant="home" />

        <div className={styles.block}>
          <Reveal>
            <StatsStrip />
          </Reveal>
        </div>

        <div className={styles.block}>
          <LogoWall />
        </div>

        <section className={styles.block} aria-labelledby="recorrido-titulo">
          <Reveal>
            <SectionHead
              eyebrow="Cómo funciona"
              id="recorrido-titulo"
              title="De tu primer paso a tu primera candidatura."
              lead="Cuatro herramientas, en el orden que quieras. Esto es lo que verás en cada una."
            />
          </Reveal>
          <Tour steps={TOUR} label="Paso del recorrido" />
        </section>

        <section className={styles.block} aria-labelledby="prueba-titulo">
          <Reveal>
            <SectionHead
              eyebrow="Pruébalo"
              id="prueba-titulo"
              title="Prueba Encaje aquí."
              lead="Un CV ficticio, el motor real de Encaje y unas ofertas de ejemplo. Sin cuenta."
              link={{ href: ROUTES.fit, label: "Usar mi CV" }}
            />
          </Reveal>
          <TryFit />
        </section>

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

        <section className={styles.block} aria-labelledby="confianza-titulo">
          <Reveal>
            <SectionHead
              eyebrow="Cómo lo hacemos"
              id="confianza-titulo"
              title="Hecho para ti, no para venderte nada."
            />
          </Reveal>
          <Reveal>
            <TrustRow />
          </Reveal>
        </section>

        <div className={styles.block}>
          <Reveal>
            <CtaBand />
          </Reveal>
        </div>
      </div>
    </>
  );
}
