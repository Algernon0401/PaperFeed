'use client';

import { useState, useEffect } from 'react';
import { 
  getPapersAction, 
  getTeamPapersAction, 
  getTeamTopicAction,
  getRankedPaperFeedAction,
  getRankedPapersForTopicAction
} from '~/lib/server/papers/actions';
import { SearchSection } from './search-section';
import { PapersDataTable } from './papers-data-table';
import { TopicManager } from './topic-manager';
import { LoadingOverlay } from "@kit/ui/loading-overlay";
import {
  Card,
  CardContent,
  CardDescription,
  CardTitle,
} from '@kit/ui/card';

// Use the types imported from papers.service.ts
interface PaperWithTopics {
  id: string;
  title: string;
  authors: string[];
  summary: string;
  published: string;
  pdf_url: string;
  link: string;
  subjects: string[];
  keywords: string[];
  source: 'arxiv' | 'other';
  paper_topic: Array<{
    topic: {
      id: string;
      name: string;
      description: string;
      created_at: string;
      updated_at: string;
    }
  }>;
}

// Uniform response type
interface PapersResponse {
  data: PaperWithTopics[] | Record<string, unknown>[];
  count: number;
  pageSize: number;
  page: number;
  pageCount: number;
  success?: boolean;
  error?: string;
}

interface PapersContentProps {
  account?: string;
  initialPage?: number;
  initialTopic?: string;
  initialQuery?: string;
  initialSource?: 'arxiv' | 'other';
  canEditTopics?: boolean;
}

const PERSONAL_FEED_WEIGHTS = {
  title: 0.5,
  abstract: 0.3,
  metadata: 0.2,
};

export function PapersContent({ 
  account,
  initialPage = 1, 
  initialTopic = '',
  initialQuery = '',
  initialSource,
  canEditTopics = false
}: PapersContentProps) {
  const [papersData, setPapersData] = useState<PapersResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentTopic, setCurrentTopic] = useState(initialTopic);
  const [isLoadingTopic, setIsLoadingTopic] = useState(canEditTopics && account);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    const fetchTeamTopic = async () => {
      if (canEditTopics && account) {
        try {
          const result = await getTeamTopicAction(account);
          if (result.success && result.data) {
            setCurrentTopic(result.data);
          }
        } catch (error) {
          console.error('Failed to fetch team topic:', error);
        } finally {
          setIsLoadingTopic(false);
        }
      }
    };

    if (canEditTopics && account) {
      fetchTeamTopic();
    }
  }, [canEditTopics, account]);

  useEffect(() => {
    const fetchPapers = async () => {
      setIsLoading(true);
      try {
        let data;
        
        if (account) {
          data = await getTeamPapersAction(
            account,
            initialPage,
            initialQuery,
            currentTopic,
            initialSource
          );
        } else {
          
          if (initialQuery) {
            console.log(`Fetching keyword search papers for: "${initialQuery}"`);
            data = await getPapersAction(
              initialPage,
              initialQuery,
              undefined,
              initialSource
            );
          } else if (currentTopic) {
            console.log(`Fetching ranked papers for topic: "${currentTopic}"`);
            const result = await getRankedPapersForTopicAction({
              topicName: currentTopic,
              weights: PERSONAL_FEED_WEIGHTS,
              limit: 20,
              page: initialPage,
            });

            if (!result.success) {
              console.error('Failed to fetch ranked papers for topic:', result.error);
              throw new Error(result.error || 'Failed to fetch papers for topic');
            }
            data = result;

          } else {
            console.log(`Fetching general ranked paper feed for page ${initialPage}...`);
            const result = await getRankedPaperFeedAction({
              weights: PERSONAL_FEED_WEIGHTS,
              limit: 20,
              page: initialPage
            });

            if (!result.success) {
              console.error('Failed to fetch ranked feed:', result.error);
              throw new Error(result.error || 'Failed to fetch ranked feed');
            }
            data = result;
          }
        }
        
        setPapersData(data as PapersResponse);
      } catch (error) {
        console.error('Failed to fetch papers:', error);
        setPapersData({ data: [], count: 0, pageSize: 20, page: 1, pageCount: 0 });
      } finally {
        setIsLoading(false);
      }
    };

    fetchPapers();
  }, [initialPage, currentTopic, initialSource, initialQuery, account, refreshTrigger]);

  const handleTopicChange = (newTopic: string) => {
    setCurrentTopic(newTopic);
  };

  const refreshPapers = () => {
    setRefreshTrigger(prev => prev + 1);
  };

  if (isLoading || isLoadingTopic) {
    return (
      <div>
        <LoadingOverlay>
          Loading papers... Please wait.
        </LoadingOverlay>
      </div>
    );
  }

  if (!papersData || !papersData.data || papersData.data.length === 0) {
    return (
      <div className="space-y-6 text-center">
        {canEditTopics && account && (
          <TopicManager 
            account={account}
            currentTopic={currentTopic}
            onTopicChange={handleTopicChange}
          />
        )}
        <SearchSection 
          initialTopic={currentTopic} 
          onSearchComplete={refreshPapers}
        />
        <Card className="text-center">
          <CardContent className="pt-6 pb-8">
            <div className="space-y-2">
              <CardTitle className="text-lg">No papers found</CardTitle>
              <CardDescription>
                Try adjusting your search criteria or check back later.
              </CardDescription>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      {canEditTopics && account && (
        <TopicManager 
          account={account}
          currentTopic={currentTopic}
          onTopicChange={handleTopicChange}
        />
      )}
      
      <SearchSection 
        initialTopic={currentTopic} 
        onSearchComplete={refreshPapers}
      />
      {/* Fix the type conversion issue */}
      <PapersDataTable initialData={{
        data: papersData.data as PaperWithTopics[],
        count: papersData.count,
        pageSize: papersData.pageSize,
        page: papersData.page,
        pageCount: papersData.pageCount
      }} />
    </div>
  );
}
