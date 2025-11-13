'use client';

import { useState } from 'react';
import { searchAndSavePapersAction } from '~/lib/server/papers/actions';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from '@kit/ui/card';
import { Button } from '@kit/ui/button';

interface SearchSectionProps {
  initialTopic?: string;
  onSearchComplete?: () => void;
}

export function SearchSection({ initialTopic = '', onSearchComplete }: SearchSectionProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; count?: number; error?: string } | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const handleManualSearch = async () => {
    if (!initialTopic.trim()) return;
    
    setLoading(true);
    setResult(null);
    setHasSearched(true);
    
    try {
      const result = await searchAndSavePapersAction(initialTopic, 20);
      setResult(result);
      if (onSearchComplete) {
        onSearchComplete();
      }
    } catch (error) {
      setResult({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Search failed' 
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardDescription>
          {initialTopic ? (
            <>Ready to search papers about: <span className="font-semibold text-foreground">{initialTopic}</span></>
          ) : (
            'Enter a topic to search for research papers'
          )}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search Button */}
        {!hasSearched && initialTopic && (
          <Button
            onClick={handleManualSearch}
            disabled={loading}
            className="w-full sm:w-auto"
          >
            {loading ? (
              <>
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
                Searching...
              </>
            ) : (
              'Search Papers'
            )}
          </Button>
        )}

        {/* Loading State */}
        {loading && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="p-3">
              <p className="text-blue-800 text-sm">
                Searching for papers about &quot;{initialTopic}&quot;...
              </p>
            </CardContent>
          </Card>
        )}

        {/* Search Result Feedback */}
        {result && (
          <Card className={
            result.success 
              ? 'border-green-200 bg-green-50' 
              : 'border-red-200 bg-red-50'
          }>
            <CardContent className="p-3">
              <p className={
                result.success 
                  ? 'text-green-800' 
                  : 'text-red-800'
              }>
                {result.success ? (
                  <>Successfully loaded {result.count} papers about &quot;{initialTopic}&quot;!</>
                ) : (
                  <>Error searching for &quot;{initialTopic}&quot;: {result.error}</>
                )}
              </p>
            </CardContent>
          </Card>
        )}
      </CardContent>
    </Card>
  );
}
