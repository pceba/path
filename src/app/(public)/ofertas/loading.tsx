import { Page, PageHeader } from "@/components/ui";
import { PostingsSkeleton } from "@/components/postings/PostingsSkeleton";

export default function Loading() {
  return (
    <Page>
      <PageHeader
        size="page"
        eyebrow="Ofertas"
        title={
          <>
            Ofertas junior <em>en España</em>
          </>
        }
      />
      <PostingsSkeleton />
    </Page>
  );
}
