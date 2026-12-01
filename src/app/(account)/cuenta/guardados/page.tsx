import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ButtonLink, EmptyState, Notice, Page, PageHeader } from "@/components/ui";
import { SavedImportBanner } from "@/components/postings/SavedImportBanner";
import { SavedList } from "@/components/postings/SavedList";
import { listSaved } from "@/lib/saved/actions";

export const metadata: Metadata = { title: "Ofertas guardadas", robots: { index: false } };

/**
 * The postings the visitor saved with «Guardar oferta». They keep the link to the original
 * posting, its title and its company, nothing else; from here they can be removed or moved to
 * the application tracker. Signed-out visitors never reach it (the proxy sends everything under
 * /cuenta to sign-in).
 */
export default async function GuardadosPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/entrar?error=config");
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/entrar?next=/cuenta/guardados");

  const items = await listSaved();

  return (
    <Page wide>
      <PageHeader
        size="tool"
        eyebrow="Mi Path"
        title={
          <>
            Ofertas <em>guardadas</em>
          </>
        }
        lead="Las ofertas que has guardado, con el enlace al anuncio original. Quita las que ya no te interesan o pasa una a tus candidaturas cuando decidas presentarte."
      />

      <SavedImportBanner />

      {items === null ? (
        <Notice tone="alert">No hemos podido leer tus ofertas guardadas. Recarga la página.</Notice>
      ) : items.length === 0 ? (
        <EmptyState
          headingLevel="h2"
          title="Aún no has guardado ninguna oferta"
          action={
            <ButtonLink href="/ofertas" variant="primary">
              Ver ofertas
            </ButtonLink>
          }
        >
          Pulsa «Guardar oferta» en cualquier oferta y la verás aquí.
        </EmptyState>
      ) : (
        <SavedList items={items} />
      )}
    </Page>
  );
}
