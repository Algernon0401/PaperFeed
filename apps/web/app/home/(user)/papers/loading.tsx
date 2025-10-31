import { PageBody, PageHeader } from '@kit/ui/page';

export default function PapersLoading() {
  return (
    <>
      <PageHeader
        title="Research Papers"
        description="Browse and manage your research paper collection"
      />
      <PageBody>
        <div className="flex justify-center items-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-gray-600">Loading papers...</span>
        </div>
      </PageBody>
    </>
  );
}
