import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Encaje } from "@/components/match/Encaje";
import { SAMPLE_POSTINGS } from "@/components/match/sample-postings";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Shell } from "@/components/ui/Shell";
import { fetchPostings } from "@/lib/postings/query";
import { resolveIndustryMeta } from "../../../../content/catalog-meta";

export const metadata: Metadata = { title: "Tu encaje (desarrollo)", robots: { index: false } };

type Search = Promise<{ industria?: string | string[] }>;

/** Same screen as `/cuenta/encaje` but without a session, for local work and e2e. Not in production. */
export default async function DevEncajePage({ searchParams }: { searchParams: Search }) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ industria }, live] = await Promise.all([searchParams, fetchPostings({})]);
  const initialIndustry = resolveIndustryMeta(industria)?.rust;
  return (
    <Shell>
      <Page narrow>
        <PageHeader
          eyebrow="Desarrollo"
          title="Tu encaje"
          lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te conviene revisar primero."
        />
        <Encaje
          postings={live.postings.length ? live.postings : SAMPLE_POSTINGS}
          initialIndustry={initialIndustry}
        />
      </Page>
    </Shell>
  );
}
