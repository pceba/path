import { Page, PageHeader } from "@/components/ui";
import { PostingsSkeleton } from "@/components/postings/PostingsSkeleton";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader eyebrow="Oportunidades" title="Ofertas junior en España" />
      <PostingsSkeleton />
    </Page>
  );
}
