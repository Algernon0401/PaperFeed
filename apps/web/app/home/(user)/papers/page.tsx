import { use } from 'react';

import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { PageBody } from '@kit/ui/page';
import { Trans } from '@kit/ui/trans';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

import { PapersContent } from '~/components/papers/papers-content';

interface PapersPageProps {
  params: Promise<{ account: string }>;
  searchParams: Promise<{ 
    topic?: string;
    query?: string;
    source?: string;
    page?: string;
  }>;
}

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();
  const title = i18n.t('teams:papers.pageTitle');

  return {
    title,
  };
};

function PapersPage({ params, searchParams }: PapersPageProps) {
  const account = use(params).account;
  const resolvedSearchParams = use(searchParams);
  const topic = resolvedSearchParams.topic || '';
  const query = resolvedSearchParams.query || '';
  const source = resolvedSearchParams.source as 'arxiv' | 'other' | undefined;
  const page = resolvedSearchParams.page ? parseInt(resolvedSearchParams.page) : 1;

  return (
    <>
      <PageBody>
        <PapersContent 
          initialTopic={topic}
          initialSource={source}
          initialPage={page}
          canEditTopics={false}
        />
      </PageBody>
    </>
  );
}

export default withI18n(PapersPage);
