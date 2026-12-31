import type { Metadata } from "next";
import { connection } from "next/server";
import { Scene } from "@/components/art/Scene";
import { Encaje } from "@/components/match/Encaje";
import { Page, PageHeader } from "@/components/ui";
import { resolveAllLinks } from "@/lib/match/links";
import { fetchPostings } from "@/lib/postings/query";
import { createClient } from "@/lib/supabase/server";
import { resolveIndustryMeta } from "../../../../content/catalog-meta";

export const metadata: Metadata = {
  title: "Tu encaje",
  description:
    "Sube tu CV, lo leemos en tu navegador y te ordenamos las ofertas. Sin cuenta y sin subir nada.",
};

type Search = Promise<{ industria?: string | string[] }>;

/** Whether a session exists. Never blocks the page: Encaje works for everyone. */
async function isSignedIn(): Promise<boolean> {
  const supabase = await createClient();
  if (!supabase) return false;
  const { data } = await supabase.auth.getUser();
  return Boolean(data.user);
}

export default async function EncajePage({ searchParams }: { searchParams: Search }) {
  // Request-time, as in production (where the session check reads cookies). Without Supabase env
  // the build would otherwise bake an empty list into static HTML, hiding the data path from CI.
  await connection();
  const [{ industria }, postingsResult, signedIn] = await Promise.all([
    searchParams,
    fetchPostings({}),
    isSignedIn(),
  ]);
  const initialIndustry = resolveIndustryMeta(industria)?.rust;
  return (
    <Page wide>
      <PageHeader
        aside={<Scene kind="fit" />}
        eyebrow="Oportunidades"
        title="Tu encaje"
        lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te convienen mirar primero. No necesitas cuenta."
      />
      <Encaje
        postings={postingsResult.postings}
        loadError={postingsResult.status === "error"}
        signedIn={signedIn}
        gapLinks={resolveAllLinks()}
        initialIndustry={initialIndustry}
      />
    </Page>
  );
}
