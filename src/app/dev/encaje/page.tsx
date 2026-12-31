import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Encaje } from "@/components/match/Encaje";
import { SAMPLE_POSTINGS } from "@/components/match/sample-postings";
import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { Shell } from "@/components/ui/Shell";
import { fetchPostings } from "@/lib/postings/query";

export const metadata: Metadata = { title: "Tu encaje (desarrollo)", robots: { index: false } };

/** Same screen as `/cuenta/encaje` but without a session, for local work and e2e. Not in production. */
export default async function DevEncajePage() {
  if (process.env.NODE_ENV === "production") notFound();
  const live = await fetchPostings({});
  return (
    <Shell>
      <Page narrow>
        <PageHeader
          eyebrow="Desarrollo"
          title="Tu encaje"
          lead="Sube tu CV, revisa lo que detectamos y mira qué ofertas te conviene revisar primero."
        />
        <Encaje postings={live.postings.length ? live.postings : SAMPLE_POSTINGS} />
      </Page>
    </Shell>
  );
}
