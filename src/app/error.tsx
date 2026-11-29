"use client";

import { Button, ButtonLink, Page, PageHeader } from "@/components/ui";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Page narrow>
      <PageHeader
        size="tool"
        eyebrow="Algo ha fallado"
        title="Esta página no ha podido cargar"
        lead="Ha sido un fallo nuestro, no tuyo. Vuelve a intentarlo; si sigue igual, prueba más tarde. Lo que hayas guardado en este navegador sigue ahí."
      />
      <p style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
        <Button variant="accent" onClick={() => reset()}>
          Reintentar
        </Button>
        <ButtonLink href="/" variant="secondary">
          Ir al inicio
        </ButtonLink>
      </p>
    </Page>
  );
}
