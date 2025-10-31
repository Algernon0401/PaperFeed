'use client';

import { useState, useEffect } from 'react';
import { getPapersAction } from '~/lib/server/papers/actions';
import { SearchSection } from './search-section';
import { PapersDataTable } from './papers-data-table';

interface PapersContentProps {
  initialPage?: number;
  initialTopic?: string;
  initialSource?: 'arxiv' | 'other';
}

export function PapersContent({ 
  initialPage = 1, 
  initialTopic = '',
  initialSource
}: PapersContentProps) {
  const [papersData, setPapersData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchPapers = async () => {
      setIsLoading(true);
      try {
        const data = await getPapersAction(
          initialPage, 
          initialTopic, 
          initialSource
        );
        setPapersData(data);
      } catch (error) {
        console.error('Failed to fetch papers:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchPapers();
  }, [initialPage, initialTopic, initialSource]);

  if (isLoading) {
    return <div>Loading papers...</div>;
  }

  if (!papersData) {
    return <div>No papers found.</div>;
  }

  return (
    <div className="space-y-6">
      <SearchSection initialTopic={initialTopic} />
      <PapersDataTable initialData={papersData} />
    </div>
  );
}
