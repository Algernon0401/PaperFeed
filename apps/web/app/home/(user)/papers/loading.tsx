import { PageBody, PageHeader } from '@kit/ui/page';
import { LoadingOverlay } from "@kit/ui/loading-overlay";

export default function PapersLoading() {
  return (
    <>
      <PageHeader
        title="Research Papers"
        description="Browse and manage your research paper collection"
      />
      <PageBody>
        <LoadingOverlay>
          Loading papers...
        </LoadingOverlay>
      </PageBody>
    </>
  );
}
