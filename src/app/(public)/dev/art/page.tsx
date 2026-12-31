import type { Metadata } from "next";
import {
  COVER_SIZES,
  COVER_SLUGS,
  EmptyArt,
  EMPTY_ART_KINDS,
  type EmptyArtKind,
} from "@/components/art";
import { Icon, ICON_LABELS, ICON_NAMES } from "@/components/icons";
import { CoverArt } from "@/components/marketing/CoverArt";
import { EmptyState } from "@/components/ui/EmptyState";
import { Page } from "@/components/ui/Page";
import { Heading, Text } from "@/components/ui/Typography";
import { getIndustry } from "../../../../../content/catalog";
import styles from "./art-gallery.module.css";

export const metadata: Metadata = {
  title: "Showcase de arte",
  robots: { index: false, follow: false },
};

const EMPTY_COPY: Record<EmptyArtKind, { title: string; text: string }> = {
  postings: { title: "Aún no hay ofertas", text: "Vuelve pronto o prepárate con las guías." },
  tracker: {
    title: "Aún no has añadido ninguna candidatura",
    text: "Apunta a qué empresas te presentas y en qué fase está cada una.",
  },
  saved: {
    title: "Nada guardado",
    text: "Usa «Guardar» en cualquier tarjeta y la encontrarás aquí.",
  },
  dates: {
    title: "Aún no hay fechas publicadas",
    text: "Cuando las webs oficiales las publiquen, aparecerán aquí.",
  },
};

function Block({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section data-art-block={name} aria-label={name} className={styles.block}>
      <Text variant="muted">{name}</Text>
      {children}
    </section>
  );
}

/** Same content twice: on the page and inside `.inverse` (the ink panel), so both surfaces show. */
function Both({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.both}>
      <div data-sample="page" className={styles.sample}>
        {children}
      </div>
      <div data-sample="panel" className={`inverse ${styles.sample} ${styles.panel}`}>
        {children}
      </div>
    </div>
  );
}

export default function ArtShowcase() {
  return (
    <Page>
      <Heading level="h1">Showcase de arte</Heading>
      <Text variant="muted">
        Página interna: portadas, iconos e ilustraciones del sistema. Todo es SVG generado en
        código, sin imágenes.
      </Text>

      <Block name="Portadas">
        <Text variant="muted">
          Cada industria, tres tamaños (hero, tarjeta, miniatura), sobre la página y sobre el panel
          de tinta. Determinista: la misma industria dibuja siempre lo mismo.
        </Text>
        {COVER_SLUGS.map((slug) => (
          <div key={slug} data-cover-row={slug} className={styles.row}>
            <Heading level="h3" as="h2">
              {getIndustry(slug)?.title ?? slug}
            </Heading>
            <Both>
              <div className={styles.covers}>
                {COVER_SIZES.map((size) => (
                  <figure key={size} className={`${styles.cover} ${styles[size]}`}>
                    <div className={styles.frame}>
                      <CoverArt slug={slug} size={size} />
                    </div>
                    <figcaption>{size}</figcaption>
                  </figure>
                ))}
              </div>
            </Both>
          </div>
        ))}
      </Block>

      <Block name="Iconos">
        <Text variant="muted">
          24 px, trazo de 1,75 px, extremos redondos, <code>currentColor</code>. Decorativos por
          defecto; con <code>title</code> cuando son lo único que hay en un control.
        </Text>
        <Both>
          <ul className={styles.icons}>
            {ICON_NAMES.map((name) => (
              <li key={name} data-icon-cell={name}>
                <Icon name={name} />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </Both>
        <Text variant="muted">Con título accesible (rol «img»):</Text>
        <ul className={styles.icons}>
          {ICON_NAMES.slice(7, 10).map((name) => (
            <li key={name} data-icon-titled={name}>
              <Icon name={name} title={ICON_LABELS[name]} />
              <span>{ICON_LABELS[name]}</span>
            </li>
          ))}
        </ul>
      </Block>

      <Block name="Estados vacíos">
        <Both>
          <div className={styles.empties}>
            {EMPTY_ART_KINDS.map((kind) => (
              <div key={kind} data-empty-kind={kind}>
                <EmptyState
                  title={EMPTY_COPY[kind].title}
                  headingLevel="h3"
                  illustration={<EmptyArt kind={kind} />}
                  compact
                >
                  {EMPTY_COPY[kind].text}
                </EmptyState>
              </div>
            ))}
          </div>
        </Both>
      </Block>
    </Page>
  );
}
