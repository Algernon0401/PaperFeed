'use client';

import { useState, useEffect } from 'react';
import { searchAndSavePapersAction } from '~/lib/server/papers/actions';

interface SearchSectionProps {
  initialTopic?: string;
}

export function SearchSection({ initialTopic = '' }: SearchSectionProps) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ success?: boolean; count?: number; error?: string } | null>(null);

  useEffect(() => {
    const handleSearch = async () => {
      if (!initialTopic.trim()) return;
      
      setLoading(true);
      setResult(null);
      
      try {
        const result = await searchAndSavePapersAction(initialTopic, 20);
        setResult(result);
      } catch (error) {
        setResult({ 
          success: false, 
          error: error instanceof Error ? error.message : 'Search failed' 
        });
      } finally {
        setLoading(false);
      }
    };

    handleSearch();
  }, [initialTopic]);

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Topic Information */}
      {initialTopic && (
        <div className="mb-4">
          <p className="text-gray-600">Searching papers about: <span className="font-semibold text-gray-900">{initialTopic}</span></p>
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <div className="p-3 rounded-lg border bg-blue-50 border-blue-200 text-blue-800">
          <p>Searching for papers about "{initialTopic}"...</p>
        </div>
      )}

      {/* Search Result Feedback */}
      {result && (
        <div className={`p-3 rounded-lg border ${
          result.success 
            ? 'bg-green-50 border-green-200 text-green-800' 
            : 'bg-red-50 border-red-200 text-red-800'
        }`}>
          {result.success ? (
            <p>Successfully load {result.count} papers about "{initialTopic}"!</p>
          ) : (
            <p>Error searching for "{initialTopic}": {result.error}</p>
          )}
        </div>
      )}
    </div>
  );
}
