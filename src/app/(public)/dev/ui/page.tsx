import type { Metadata } from "next";
import {
  Accordion,
  Button,
  ButtonLink,
  Callout,
  Card,
  Checkbox,
  Cite,
  EmptyState,
  Field,
  Fieldset,
  Heading,
  Input,
  Kbd,
  Kicker,
  PageHeader,
  Notice,
  Page,
  Panel,
  Progress,
  Prose,
  RouteDivider,
  ReviewedBy,
  Skeleton,
  SourceList,
  Stat,
  StatBar,
  Tabs,
  Tag,
  Text,
  Timeline,
  PathSymbol,
  Wordmark,
} from "@/components/ui";
import { ChipDemo, FilterBarDemo, SegmentedDemo, SheetDemo, TooltipDemo } from "./Demos";

export const metadata: Metadata = {
  title: "Showcase de UI",
  robots: { index: false, follow: false },
};

const sources = [
  {
    title: "Encuesta de ejemplo sobre empleo juvenil",
    url: "https://example.org/encuesta",
    publisher: "Organismo de ejemplo",
    accessed: "27 nov 2026",
  },
];

function Block({ name, children }: { name: string; children: React.ReactNode }) {
  return (
    <section
      data-primitive={name}
      aria-label={name}
      style={{
        display: "grid",
        gap: "var(--space-4)",
        padding: "var(--space-8) 0",
        borderBottom: "1px solid var(--color-border)",
      }}
    >
      <Kicker>{name}</Kicker>
      {children}
    </section>
  );
}

/** Same content twice: on the page, and inside `.inverse` (the ink panel), so both surfaces show. */
function Both({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        display: "grid",
        gap: "var(--space-4)",
        gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 22rem), 1fr))",
      }}
    >
      <div data-sample="page" style={{ minWidth: 0 }}>
        {children}
      </div>
      <div
        className="inverse"
        data-sample="panel"
        style={{ minWidth: 0, padding: "var(--space-4)", borderRadius: "var(--radius-lg)" }}
      >
        {children}
      </div>
    </div>
  );
}

/** A 375 px wide frame: it narrows the container, so container-query primitives collapse as on a phone. */
function Phone({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-frame="375"
      style={{
        inlineSize: "min(100%, 375px)",
        padding: "var(--space-4)",
        border: "1px dashed var(--color-rule)",
        borderRadius: "var(--radius-xl)",
        background: "var(--color-bg)",
      }}
    >
      {children}
    </div>
  );
}

export default function UiShowcase() {
  return (
    <Page>
      <Heading level="h1">Showcase de UI</Heading>
      <Text variant="muted">Página interna: todos los primitivos del sistema de diseño.</Text>

      <Block name="Marca">
        <div
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-6)" }}
        >
          <Wordmark />
          <Wordmark size="lg" />
        </div>
        <div
          style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "var(--space-6)" }}
        >
          <PathSymbol />
          <span style={{ fontSize: 72 }}>
            <PathSymbol />
          </span>
          <span style={{ fontSize: 18 }}>
            <PathSymbol />
          </span>
          <span
            className="inverse"
            style={{ padding: "var(--space-4)", background: "var(--color-bg)" }}
          >
            <Wordmark variant="inverse" />
          </span>
          <span
            className="inverse"
            style={{ padding: "var(--space-4)", background: "var(--color-bg)" }}
          >
            <PathSymbol variant="inverse" />
          </span>
        </div>
        <Text variant="muted">
          Rosa de los vientos con norte verde azulado: en el encabezado, el pie y las tarjetas OG.
          Sobre el panel oscuro y las superficies verde azuladas, variante inverse.
        </Text>
      </Block>

      <Block name="Tipografía">
        <Heading level="display" as="h2">
          Display
        </Heading>
        <Heading level="h1" as="h2">
          Título 1
        </Heading>
        <Heading level="h2" as="h3">
          Título 2
        </Heading>
        <Heading level="h3" as="h4">
          Título 3
        </Heading>
        <p
          style={{
            fontFamily: "var(--font-sans)",
            fontVariantNumeric: "var(--numeric-tabular)",
            fontSize: "var(--text-sm)",
            margin: 0,
          }}
        >
          Cifras tabulares: 0123456789, 12 %, 45.000 €, capítulo 03
        </p>
        <Text variant="lead">Párrafo destacado para abrir una sección.</Text>
        <Text>Párrafo normal con medida de lectura cómoda para textos largos.</Text>
        <Text variant="muted">Texto secundario.</Text>
        <Prose>
          <p>
            Contenido largo con una cita
            <Cite n={1} /> y un <a href="#fuente-1">enlace</a>.
          </p>
          <ul>
            <li>Primer punto</li>
            <li>Segundo punto</li>
          </ul>
          <blockquote>Una cita destacada.</blockquote>
        </Prose>
      </Block>

      <Block name="Botón">
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
          <Button>Principal</Button>
          <Button variant="accent">Acento</Button>
          <Button variant="secondary">Secundario</Button>
          <Button variant="danger">Peligro</Button>
          <Button variant="ghost">Fantasma</Button>
          <Button disabled>Desactivado</Button>
          <ButtonLink href="/industrias" arrow>
            Enlace con flecha
          </ButtonLink>
        </div>
      </Block>

      <Block name="Tarjeta">
        <Both>
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <Card
              title="Con enlace"
              href="/industrias"
              eyebrow={<Tag tone="success">Disponible</Tag>}
            >
              Toda la tarjeta es un enlace.
            </Card>
            <Card title="Atenuada" muted eyebrow={<Tag tone="muted">Próximamente</Tag>}>
              Sin enlace.
            </Card>
            <Card variant="link" title="Variante enlace" href="/industrias">
              Con flecha al final.
            </Card>
            <Card variant="stat" title="Guías disponibles" value="12" />
            <Card
              variant="tool"
              title="Variante herramienta"
              href="/diagnostico"
              icon={<span>◆</span>}
            >
              Con icono delante del título.
            </Card>
            <Card
              variant="posting"
              eyebrow="Empresa de ejemplo"
              title="Analista junior"
              meta="Madrid, hace 2 días"
              action={
                <Tag variant="solid" tone="accent">
                  Nueva
                </Tag>
              }
            />
            <Card
              variant="resource"
              eyebrow={<Tag variant="mono">Guía</Tag>}
              title="Recurso de ejemplo"
              meta="Revisado 27 nov 2026"
              action={<Button variant="secondary">Guardar</Button>}
            >
              Una nota breve sobre qué encontrarás.
            </Card>
          </div>
        </Both>
      </Block>

      <Block name="Etiqueta">
        <Both>
          <div style={{ display: "grid", gap: "var(--space-3)" }}>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
              <Tag>Neutral</Tag>
              <Tag tone="accent">Acento</Tag>
              <Tag tone="success">Éxito</Tag>
              <Tag tone="warning">Aviso</Tag>
              <Tag tone="danger">Error</Tag>
              <Tag tone="muted">Atenuada</Tag>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
              <Tag variant="mono">Guía</Tag>
              <Tag variant="mono" tone="accent">
                Junior
              </Tag>
              <Tag variant="mono" tone="success">
                Abierta
              </Tag>
              <Tag variant="solid" tone="accent">
                Nueva
              </Tag>
              <Tag variant="solid">Cerrada</Tag>
            </div>
          </div>
        </Both>
      </Block>

      <Block name="Cabecera de página">
        <Text variant="muted">
          Tres tamaños, una regla de padding: hero (96 px), página (68 px), herramienta (46 px).
        </Text>
        <Both>
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <PageHeader
              size="hero"
              eyebrow="Hero"
              title="Una portada."
              lead="Solo / y /industrias."
            />
            <PageHeader
              size="page"
              eyebrow="Página"
              title="Una guía."
              lead="Guías, biblioteca, ofertas."
            />
            <PageHeader
              size="tool"
              eyebrow="Herramienta"
              title="Una herramienta."
              lead="Diagnóstico, candidaturas."
              actions={<Button>Acción</Button>}
              aside={<Stat value="6" label="industrias" />}
            />
          </div>
        </Both>
      </Block>

      <Block name="Divisor de ruta">
        <Text variant="muted">
          La línea de ruta como corte de sección: decorativa, sin rol. Silenciosa por defecto, teal
          una vez por página como máximo.
        </Text>
        <Both>
          <div style={{ display: "grid" }}>
            <RouteDivider space="none" />
            <p style={{ margin: "var(--space-4) 0" }}>Entre dos secciones.</p>
            <RouteDivider space="none" tone="accent" dot="end" />
          </div>
        </Both>
      </Block>

      <Block name="Chip y barra de filtros">
        <Both>
          <ChipDemo />
        </Both>
        <Text variant="muted">
          Barra de filtros en un marco de 375 px: los grupos van tras «Filtros».
        </Text>
        <Phone>
          <FilterBarDemo />
        </Phone>
        <Text variant="muted">Y a ancho completo.</Text>
        <FilterBarDemo />
      </Block>

      <Block name="Estado vacío y esqueleto">
        <Both>
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <EmptyState
              title="Aún no hay ofertas"
              icon={
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                  <circle cx="11" cy="11" r="6" />
                  <path d="m20 20-4-4" strokeLinecap="round" />
                </svg>
              }
              action={<Button variant="secondary">Ver guías</Button>}
            >
              Vuelve pronto o prepárate con las guías mientras tanto.
            </EmptyState>
            <div
              role="status"
              aria-label="Cargando ejemplo"
              style={{ display: "grid", gap: "var(--space-3)" }}
            >
              <Skeleton height="1.5rem" width="40%" />
              <Skeleton lines={3} />
              <Skeleton height="5rem" />
            </div>
          </div>
        </Both>
      </Block>

      <Block name="Cifras y progreso">
        <Both>
          <div style={{ display: "grid", gap: "var(--space-4)" }}>
            <StatBar
              label="Resumen"
              items={[
                { label: "Guías", value: 12 },
                { label: "Recursos", value: 32, hint: "Revisados" },
                { label: "Ofertas", value: 0 },
              ]}
            />
            <Progress value={3} max={4} label="Pasos completados" showValue />
            <div style={{ display: "flex", gap: "var(--space-4)" }}>
              <Progress variant="ring" value={1} max={4} label="Perfil" />
              <Progress variant="ring" value={4} max={4} label="Perfil completo" />
            </div>
          </div>
        </Both>
      </Block>

      <Block name="Selector segmentado">
        <Both>
          <SegmentedDemo />
        </Both>
      </Block>

      <Block name="Tooltip, tecla y hoja">
        <TooltipDemo />
        <Text>
          Atajos: <Kbd>⌘</Kbd> <Kbd>K</Kbd> abre la paleta, <Kbd>Esc</Kbd> la cierra.
        </Text>
        <div>
          <SheetDemo />
        </div>
      </Block>

      <Block name="Texturas (v7)">
        <Text variant="muted">
          Opt-in: <code>texture-grain</code> (papel) y <code>texture-route</code> (ruta). La página
          ya lleva el grano de fondo.
        </Text>
        <div
          className="texture-grain"
          style={{
            padding: "var(--space-8)",
            borderRadius: "var(--radius-xl)",
            background: "var(--color-surface)",
          }}
        >
          <Text>Superficie con grano de papel.</Text>
        </div>
        <div
          className="texture-route"
          style={{
            minHeight: "24rem",
            padding: "var(--space-8)",
            borderRadius: "var(--radius-xl)",
            border: "1px solid var(--color-border)",
          }}
        >
          <Text>Bloque con la línea de ruta en la esquina.</Text>
        </div>
      </Block>

      <Block name="Aviso">
        <Callout>Información general.</Callout>
        <Callout tone="warning">Algo a tener en cuenta.</Callout>
        <Callout tone="danger">Algo importante.</Callout>
        <Callout tone="success" title="Truco">
          Un consejo práctico.
        </Callout>
      </Block>

      <Block name="Pestañas">
        <Tabs
          label="Ejemplo de pestañas"
          items={[
            { id: "uno", label: "Primero", content: <Text>Contenido del primer panel.</Text> },
            { id: "dos", label: "Segundo", content: <Text>Contenido del segundo panel.</Text> },
            { id: "tres", label: "Tercero", content: <Text>Contenido del tercer panel.</Text> },
          ]}
        />
      </Block>

      <Block name="Acordeón">
        <Accordion
          items={[
            { id: "a", title: "¿Qué es esto?", content: <p>Una respuesta breve.</p>, open: true },
            { id: "b", title: "¿Cuesta dinero?", content: <p>No.</p> },
          ]}
        />
      </Block>

      <Block name="Línea de tiempo">
        <Timeline
          steps={[
            { label: "Fase 1", title: "Solicitud", content: <p>CV y carta.</p> },
            { label: "Fase 2", title: "Pruebas online" },
            { label: "Fase 3", title: "Entrevistas", content: <p>Casos y encaje.</p> },
          ]}
        />
      </Block>

      <Block name="Cifra">
        <div
          style={{
            display: "grid",
            gap: "var(--space-4)",
            gridTemplateColumns: "repeat(auto-fit, minmax(10rem, 1fr))",
          }}
        >
          <Stat value="3" label="Fases de selección" source="Fuente de ejemplo" />
          <Stat value="24 %" label="Ofertas junior" />
        </div>
      </Block>

      <Block name="Formulario">
        <div style={{ maxWidth: "32rem" }}>
          <Panel title="Panel de ejemplo">
            <Notice>Cambios guardados.</Notice>
            <Notice tone="alert">Escribe un correo válido.</Notice>
            <Field id="demo-email" label="Correo electrónico" hint="Nunca lo compartimos.">
              <Input id="demo-email" type="email" aria-describedby="demo-email-hint" />
            </Field>
            <Fieldset legend="Grupo de campos">
              <Checkbox>Acepto las condiciones de ejemplo</Checkbox>
            </Fieldset>
          </Panel>
        </div>
      </Block>

      <Block name="Fuentes y revisión">
        <ReviewedBy reviewer="Equipo editorial" reviewedAt="2026-11-27" nextReview="2027-05-27" />
        <SourceList sources={sources} />
      </Block>
    </Page>
  );
}
