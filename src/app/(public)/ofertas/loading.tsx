import { Page } from "@/components/ui/Page";
import { PageHeader } from "@/components/ui/PageHeader";
import { PostingsSkeleton } from "@/components/postings/PostingsSkeleton";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader eyebrow="Oportunidades" title="Ofertas junior en España" />
      <PostingsSkeleton />
    </Page>
  );
}
