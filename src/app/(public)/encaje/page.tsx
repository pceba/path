import type { Metadata } from "next";
import { connection } from "next/server";
import { Encaje } from "@/components/match/Encaje";
import { NextStepBand } from "@/components/next-step/NextStepBand";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { COMPANY_REFS } from "@/lib/companies/data";
import type { Industry } from "@/lib/generated/Industry";
import { resolveAllLinks } from "@/lib/match/links";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { fetchPostings } from "@/lib/postings/query";
import { fetchTargetIndustries } from "@/lib/profile/target-industries";
import { createClient } from "@/lib/supabase/server";
import { fetchTrackedRefs } from "@/lib/tracker/query";
import type { TrackedRef } from "@/lib/tracker/tracked-refs";
import { resolveIndustryMeta } from "../../../../content/catalog-meta";

export const metadata: Metadata = {
  title: "Tu encaje",
  description:
    "Sube tu CV y te ordenamos las ofertas que mejor encajan contigo, sin subir tus archivos a ningún servidor.",
};

type Search = Promise<{ industria?: string | string[] }>;

/** Whether a session exists, saved/tracked postings, and saved onboarding sectors. Never blocks the page. */
async function accountState(): Promise<{
  signedIn: boolean;
  savedRefs: string[];
  trackedRefs: TrackedRef[];
  targetIndustries: Industry[];
}> {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, savedRefs: [], trackedRefs: [], targetIndustries: [] };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { signedIn: false, savedRefs: [], trackedRefs: [], targetIndustries: [] };
  // RLS leaves this user's rows only. A failed read just shows nothing as saved/tracked.
  const [savedRes, trackedRefs, targetIndustries] = await Promise.all([
    supabase.from("saved_items").select("ref").eq("kind", "posting"),
    fetchTrackedRefs(supabase),
    fetchTargetIndustries(supabase, data.user.id),
  ]);
  return {
    signedIn: true,
    savedRefs: (savedRes.data ?? []).map((r) => r.ref as string),
    trackedRefs,
    targetIndustries: targetIndustries.engine,
  };
}

export default async function EncajePage({ searchParams }: { searchParams: Search }) {
  // Request-time, as in production (where the session check reads cookies). Without Supabase env
  // the build would otherwise bake an empty list into static HTML, hiding the data path from CI.
  await connection();
  const [{ industria }, postingsResult, account] = await Promise.all([
    searchParams,
    fetchPostings({}),
    accountState(),
  ]);
  const initialIndustry = resolveIndustryMeta(industria)?.rust;
  return (
    <>
      <Page wide>
        <PageHeader
          eyebrow="Oportunidades"
          title="Tu encaje"
          lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te conviene revisar primero. No necesitas cuenta."
        />
        <Encaje
          postings={postingsResult.postings}
          loadError={postingsResult.status === "error"}
          signedIn={account.signedIn}
          savedRefs={account.savedRefs}
          trackedRefs={account.trackedRefs}
          companies={COMPANY_REFS}
          gapLinks={resolveAllLinks()}
          initialIndustry={initialIndustry}
          initialIndustries={account.targetIndustries}
        />
      </Page>
      <NextStepBand actions={[NEXT_STEP_ACTIONS.tracker, NEXT_STEP_ACTIONS.alerts]} />
    </>
  );
}
