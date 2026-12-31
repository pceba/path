import type { Metadata } from "next";
import { Scene } from "@/components/art/Scene";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { PostingsBrowser } from "@/components/postings/PostingsBrowser";
import { COMPANY_REFS } from "@/lib/companies/data";
import { fetchPostings, PAGE_SIZE } from "@/lib/postings/query";
import { createClient } from "@/lib/supabase/server";
import { parseFilters } from "@/lib/postings/types";
import styles from "./ofertas.module.css";

export const metadata: Metadata = {
  title: "Ofertas junior",
  description:
    "Prácticas y puestos junior en España, recogidos una vez al día de fuentes oficiales. Cada oferta enlaza a su anuncio original.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Decides where «Guardar oferta» and «Añadir a candidaturas» save (account or this browser) and,
 * signed in, which postings are already saved. Postings stay public: nothing here filters them.
 */
async function savedState(): Promise<{ signedIn: boolean; refs: string[] }> {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, refs: [] };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { signedIn: false, refs: [] };
  // RLS leaves this user's rows only. A failed read just shows nothing as saved.
  const { data: rows } = await supabase.from("saved_items").select("ref").eq("kind", "posting");
  return { signedIn: true, refs: (rows ?? []).map((r) => r.ref as string) };
}

export default async function OffersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [postingsResult, saved] = await Promise.all([fetchPostings(filters), savedState()]);
  const query = (first(params.q) ?? "").slice(0, 80);
  const sort = first(params.orden) === "encaje" ? "encaje" : "recientes";

  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="offers" />}
        eyebrow="Oportunidades"
        title="Ofertas junior en España"
        lead="Prácticas, trainee y puestos junior de webs de empleo oficiales de empresas y de portales que permiten mostrar sus anuncios. Se actualizan una vez al día; cada oferta enlaza al anuncio original, que es donde se solicita."
      />

      <PostingsBrowser
        postings={postingsResult.postings}
        loadError={postingsResult.status === "error"}
        filters={filters}
        initialQuery={query}
        initialSort={sort}
        pageSize={PAGE_SIZE}
        signedIn={saved.signedIn}
        savedRefs={saved.refs}
        onlySaved={first(params.guardadas) === "1"}
        companies={COMPANY_REFS}
      />

      <p className={styles.note}>
        Recogemos las ofertas directamente de las webs de empleo oficiales de cada empresa y portal,
        sin rastrear páginas. No garantizamos que sigan abiertas: confirma siempre en el anuncio
        original.
      </p>
    </Page>
  );
}
