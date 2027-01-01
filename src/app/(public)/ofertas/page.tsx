import type { Metadata } from "next";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { PostingsBrowser } from "@/components/postings/PostingsBrowser";
import { COMPANY_REFS } from "@/lib/companies/data";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { fetchPostings, PAGE_SIZE } from "@/lib/postings/query";
import { createClient } from "@/lib/supabase/server";
import { parseFilters, type Industry } from "@/lib/postings/types";
import { fetchTargetIndustries } from "@/lib/profile/target-industries";
import { fetchTrackedRefs } from "@/lib/tracker/query";
import type { TrackedRef } from "@/lib/tracker/tracked-refs";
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
 * signed in, which postings are already saved or tracked, plus the user's saved onboarding sectors.
 * Postings stay public: nothing here filters the cached server query.
 */
async function accountState(): Promise<{
  signedIn: boolean;
  refs: string[];
  trackedRefs: TrackedRef[];
  targetIndustries: Industry[];
}> {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, refs: [], trackedRefs: [], targetIndustries: [] };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { signedIn: false, refs: [], trackedRefs: [], targetIndustries: [] };
  // RLS leaves this user's rows only. A failed read just shows nothing as saved/tracked.
  const [savedRes, trackedRefs, targetIndustries] = await Promise.all([
    supabase.from("saved_items").select("ref").eq("kind", "posting"),
    fetchTrackedRefs(supabase),
    fetchTargetIndustries(supabase, data.user.id),
  ]);
  return {
    signedIn: true,
    refs: (savedRes.data ?? []).map((r) => r.ref as string),
    trackedRefs,
    targetIndustries: targetIndustries.engine,
  };
}

export default async function OffersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const [postingsResult, account] = await Promise.all([fetchPostings(filters), accountState()]);
  const query = (first(params.q) ?? "").slice(0, 80);
  const sort = first(params.orden) === "encaje" ? "encaje" : "recientes";
  const initialOnlyMySectors =
    first(params.mis_sectores) === "1" && !filters.industry && account.targetIndustries.length > 0;

  return (
    <>
      <Page wide>
        <PageHeader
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
          signedIn={account.signedIn}
          savedRefs={account.refs}
          trackedRefs={account.trackedRefs}
          targetIndustries={account.targetIndustries}
          initialOnlyMySectors={initialOnlyMySectors}
          onlySaved={first(params.guardadas) === "1"}
          companies={COMPANY_REFS}
        />

        <p className={styles.note}>
          Recogemos las ofertas directamente de las webs de empleo oficiales de cada empresa y
          portal, sin rastrear páginas. No garantizamos que sigan abiertas: confirma siempre en el
          anuncio original.
        </p>
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.alerts, NEXT_STEP_ACTIONS.tracker]} />
    </>
  );
}
