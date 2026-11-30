import { Page, PageHeader } from "@/components/ui";
import { PostingsSkeleton } from "@/components/postings/PostingsSkeleton";

export default function Loading() {
  return (
    <Page wide>
      <PageHeader
        size="tool"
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
