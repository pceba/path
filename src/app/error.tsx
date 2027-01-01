"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { ErrorShell } from "@/components/ui/ErrorShell";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { ROUTES } from "@/components/ui/site-data";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <ErrorShell>
      <Page narrow>
        <PageHeader
          eyebrow="Algo ha fallado"
          title="Esta página no ha podido cargar"
          lead="Ha sido un fallo nuestro, no tuyo. Vuelve a intentarlo; si sigue igual, prueba más tarde. Lo que hayas guardado en este navegador sigue ahí."
        />
        <p style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-3)" }}>
          <Button variant="accent" onClick={() => reset()}>
            Reintentar
          </Button>
          <ButtonLink href={ROUTES.home} variant="secondary">
            Ir al inicio
          </ButtonLink>
          <ButtonLink href={ROUTES.industries} variant="secondary">
            Industrias
          </ButtonLink>
          <ButtonLink href={ROUTES.diagnostic} variant="secondary">
            Diagnóstico
          </ButtonLink>
          <ButtonLink href={ROUTES.tracker} variant="secondary">
            Candidaturas
          </ButtonLink>
        </p>
      </Page>
    </ErrorShell>
  );
}
