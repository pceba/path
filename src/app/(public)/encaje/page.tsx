import type { Metadata } from "next";
import { connection } from "next/server";
import { Encaje } from "@/components/match/Encaje";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import type { Industry } from "@/lib/generated/Industry";
import { resolveAllLinks } from "@/lib/match/links";
import { fetchPostings } from "@/lib/postings/query";
import { fetchTargetIndustries } from "@/lib/profile/target-industries";
import { createClient } from "@/lib/supabase/server";
import { fetchTrackedRefs } from "@/lib/tracker/query";
import type { TrackedRef } from "@/lib/tracker/tracked-refs";
import { resolveIndustryMeta } from "../../../../content/catalog-meta";

export const metadata: Metadata = {
  title: "Tu encaje",
  description:
    "Sube tu CV, lo leemos en tu navegador y te ordenamos las ofertas. Sin cuenta y sin subir nada.",
};

type Search = Promise<{ industria?: string | string[] }>;

/** Whether a session exists, which applications are tracked, and saved onboarding sectors. Never blocks the page. */
async function accountState(): Promise<{
  signedIn: boolean;
  trackedRefs: TrackedRef[];
  targetIndustries: Industry[];
}> {
  const supabase = await createClient();
  if (!supabase) return { signedIn: false, trackedRefs: [], targetIndustries: [] };
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { signedIn: false, trackedRefs: [], targetIndustries: [] };
  const [trackedRefs, targetIndustries] = await Promise.all([
    fetchTrackedRefs(supabase),
    fetchTargetIndustries(supabase, data.user.id),
  ]);
  return { signedIn: true, trackedRefs, targetIndustries: targetIndustries.engine };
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
        trackedRefs={account.trackedRefs}
        gapLinks={resolveAllLinks()}
        initialIndustry={initialIndustry}
        initialIndustries={account.targetIndustries}
      />
    </Page>
  );
}
