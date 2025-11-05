'use client';

import { useState, useEffect } from 'react';
import { getPapersAction, getTeamPapersAction, getTeamTopicAction } from '~/lib/server/papers/actions';
import { SearchSection } from './search-section';
import { PapersDataTable } from './papers-data-table';
import { TopicManager } from './topic-manager';

interface PapersContentProps {
  account?: string;
  initialPage?: number;
  initialTopic?: string;
  initialQuery?: string;
  initialSource?: 'arxiv' | 'other';
  canEditTopics?: boolean;
}

export function PapersContent({ 
  account,
  initialPage = 1, 
  initialTopic = '',
  initialQuery = '',
  initialSource,
  canEditTopics = false
}: PapersContentProps) {
  const [papersData, setPapersData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [currentTopic, setCurrentTopic] = useState(initialTopic);
  const [isLoadingTopic, setIsLoadingTopic] = useState(canEditTopics && account);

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
          // team page
          data = await getTeamPapersAction(
            account,
            initialPage,
            initialQuery,
            currentTopic,
            initialSource
          );
        } else {
          // personal page
          data = await getPapersAction(
            initialPage,
            initialQuery,
            currentTopic,
            initialSource
          );
        }
        
        setPapersData(data);
      } catch (error) {
        console.error('Failed to fetch papers:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPapers();
  }, [initialPage, currentTopic, initialSource, initialQuery, account]);

  const handleTopicChange = (newTopic: string) => {
    setCurrentTopic(newTopic);
  };

  if (isLoading || isLoadingTopic) {
    return <div>Loading...</div>;
  }

  if (!papersData) {
    return <div>No papers found.</div>;
  }

  return (
    <div className="space-y-6">
      {/* The team page displays the topic manager */}
      {canEditTopics && account && (
        <TopicManager 
          account={account}
          currentTopic={currentTopic}
          onTopicChange={handleTopicChange}
        />
      )}
      
      <SearchSection initialTopic={currentTopic} />
      <PapersDataTable initialData={papersData} />
    </div>
  );
}
