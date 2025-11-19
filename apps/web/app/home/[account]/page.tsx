import { use } from 'react';

import { AppBreadcrumbs } from '@kit/ui/app-breadcrumbs';
import { PageBody } from '@kit/ui/page';
import { Trans } from '@kit/ui/trans';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

import { PapersContent } from '~/components/papers/papers-content';

import { TeamAccountLayoutPageHeader } from './_components/team-account-layout-page-header';

interface TeamAccountHomePageProps {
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
  const title = i18n.t('teams:home.pageTitle');

  return {
    title,
  };
};

function TeamAccountHomePage({ params, searchParams }: TeamAccountHomePageProps) {
  const { account } = use(params);
  const resolvedSearchParams = use(searchParams);
  const topic = resolvedSearchParams.topic || '';
  const query = resolvedSearchParams.query || '';
  const source = resolvedSearchParams.source as 'arxiv' | 'other' | undefined;
  const page = resolvedSearchParams.page ? parseInt(resolvedSearchParams.page) : 1;

  return (
    <>
      <TeamAccountLayoutPageHeader
        account={account}
        title={<Trans i18nKey={'common:routes.dashboard'} />}
        description={<AppBreadcrumbs />}
      />

      <PageBody>
        <PapersContent 
          account={account}
          initialTopic={topic}
          initialQuery={query}
          initialSource={source}
          initialPage={page}
          canEditTopics={true}
        />
      </PageBody>
    </>
  );
}

export default withI18n(TeamAccountHomePage);
