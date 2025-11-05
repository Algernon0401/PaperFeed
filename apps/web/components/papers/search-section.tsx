'use client';

import { useState } from 'react';
import { searchAndSavePapersAction } from '~/lib/server/papers/actions';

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
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      {/* Topic Information */}
      {initialTopic && (
        <div className="mb-4">
          <p className="text-gray-600">Ready to search papers about: <span className="font-semibold text-gray-900">{initialTopic}</span></p>
        </div>
      )}

      {/* Search Button */}
      {!hasSearched && initialTopic && (
        <div className="mb-4">
          <button
            onClick={handleManualSearch}
            disabled={loading}
            className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Search Papers'}
          </button>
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
            <p>Successfully loaded {result.count} papers about "{initialTopic}"!</p>
          ) : (
            <p>Error searching for "{initialTopic}": {result.error}</p>
          )}
        </div>
      )}
    </div>
  );
}
