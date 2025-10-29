'use client';

import { useState, useEffect, useRef } from 'react';
import { ArxivPaper, arxivService } from '~/lib/arxiv/arxiv-api';

// Paging control component
function PaginationControls({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  return (
    <div className="flex justify-center items-center gap-2 my-4">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className={`px-3 py-1 rounded-lg border ${
          currentPage === 1
            ? 'text-gray-400 border-gray-200 cursor-not-allowed'
            : 'text-gray-700 border-gray-300 hover:bg-gray-100'
        }`}
      >
        Previous
      </button>
      <span className="px-3 py-1 text-gray-700">{currentPage} / {totalPages}</span>
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className={`px-3 py-1 rounded-lg border ${
          currentPage === totalPages
            ? 'text-gray-400 border-gray-200 cursor-not-allowed'
            : 'text-gray-700 border-gray-300 hover:bg-gray-100'
        }`}
      >
        Next
      </button>
    </div>
  );
}

interface DailyPapersContentProps {
  presetTopic?: string | null;
}

export function DailyPapersContent({ presetTopic }: DailyPapersContentProps) {
  const [customTopic, setCustomTopic] = useState('');
  const [selectedTopic, setSelectedTopic] = useState<string | null>(presetTopic || null);
  const [papers, setPapers] = useState<ArxivPaper[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recentTopics, setRecentTopics] = useState<string[]>([]);

  const [currentPage, setCurrentPage] = useState(1);
  const RESULTS_PER_PAGE = 20;

  const listRef = useRef<HTMLDivElement>(null);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    listRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (presetTopic) {
      setSelectedTopic(presetTopic);
      setCustomTopic(presetTopic);
    }
  }, [presetTopic]);

  useEffect(() => {
    async function fetchPapers() {
      if (!selectedTopic) return;

      try {
        setLoading(true);
        setError(null);

        const maxResults = RESULTS_PER_PAGE;
        const totalPagesToFetch = 10;
        let allPapers: ArxivPaper[] = [];

        for (let i = 0; i < totalPagesToFetch; i++) {
          const start = i * maxResults;
          const fetched = await arxivService.searchPapers(selectedTopic, maxResults, start);
          allPapers = allPapers.concat(fetched);
          if (fetched.length < maxResults) break;
        }

        allPapers.sort((a, b) => b.published.getTime() - a.published.getTime());
        setPapers(allPapers);

        setRecentTopics(prev => {
          const updated = [selectedTopic, ...prev.filter(t => t !== selectedTopic)];
          return updated.slice(0, 8);
        });

        setCurrentPage(1);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to fetch papers');
      } finally {
        setLoading(false);
      }
    }

    fetchPapers();
  }, [selectedTopic]);

  const handleSearch = () => {
    if (customTopic.trim() === '') {
      setError('Please enter a research topic');
      return;
    }
    setSelectedTopic(customTopic.trim());
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') handleSearch();
  };

  const startIdx = (currentPage - 1) * RESULTS_PER_PAGE;
  const endIdx = startIdx + RESULTS_PER_PAGE;
  const currentPapers = papers.slice(startIdx, endIdx);
  const totalPages = Math.ceil(papers.length / RESULTS_PER_PAGE);

  return (
    <div className="space-y-6">
      {/* Header & Search */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="mb-4">
          <h2 className="text-2xl font-bold text-gray-900">Paper Search</h2>
          <p className="text-gray-600 mt-1">Search and browse the latest research papers</p>
        </div>

        {/* Input */}
        <div className="mb-4 flex gap-2">
          <input
            type="text"
            value={customTopic}
            onChange={e => setCustomTopic(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="e.g. artificial intelligence, machine learning..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={handleSearch}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Search
          </button>
        </div>

        {/* Recent Topics */}
        {recentTopics.length > 0 && (
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Recent Topics:
            </label>
            <div className="flex flex-wrap gap-2">
              {recentTopics.map(topic => (
                <button
                  key={topic}
                  onClick={() => setSelectedTopic(topic)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    selectedTopic === topic
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Search Status */}
        {selectedTopic && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              Showing <strong>{papers.length}</strong> papers for topic: <strong>"{selectedTopic}"</strong>
            </p>
          </div>
        )}
      </div>

      {/* Paper List */}
      <div ref={listRef} className="bg-white border border-gray-200 rounded-lg p-6">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Loading papers...</span>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">Error: {error}</p>
          </div>
        ) : currentPapers.length === 0 && selectedTopic ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-4xl mb-4">📄</div>
            <p className="text-lg mb-2">No papers found for this topic</p>
            <p className="text-sm">Try another search term.</p>
          </div>
        ) : (
          <>
            {/* Top pagination */}
            {totalPages > 1 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={setCurrentPage}
              />
            )}

            <div className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Page {currentPage} / {totalPages} - Showing {currentPapers.length} papers
                </h3>
                <div className="text-sm text-gray-500">Sorted by publication date (latest first)</div>
              </div>

              {currentPapers.map(paper => (
                <PaperCard key={paper.id} paper={paper} />
              ))}
            </div>

            {/* Bottom pagination */}
            {totalPages > 1 && (
              <PaginationControls
                currentPage={currentPage}
                totalPages={totalPages}
                onPageChange={handlePageChange}
              />
            )}
          </>
        )}
      </div>
    </div>
  );
}

// Paper Card Component
function PaperCard({ paper }: { paper: ArxivPaper }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
      <div className="flex justify-between items-start gap-4 mb-2">
        <h4 className="font-semibold text-gray-900 flex-1 text-lg leading-tight">
          <a
            href={paper.link}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-blue-600 transition-colors"
          >
            {paper.title}
          </a>
        </h4>
        <div className="flex gap-2 flex-shrink-0">
          <a
            href={paper.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors font-medium"
            title="Download PDF"
          >
            PDF
          </a>
          <button
            onClick={() => setExpanded(!expanded)}
            className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded hover:bg-gray-200 transition-colors font-medium"
          >
            {expanded ? 'Less' : 'More'}
          </button>
        </div>
      </div>

      <p className="text-sm text-gray-600 mb-2">
        {paper.authors.slice(0, 5).join(', ')}
        {paper.authors.length > 5 && ` and ${paper.authors.length - 5} more`}
      </p>

      {expanded && (
        <div className="mt-3 space-y-3 border-t pt-3">
          <div>
            <h5 className="text-sm font-medium text-gray-700 mb-2">Abstract:</h5>
            <p className="text-sm text-gray-700 leading-relaxed">{paper.summary}</p>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mt-3 text-xs text-gray-500 pt-2 border-t">
        <span>
          Published: {paper.published.toLocaleDateString()} at{' '}
          {paper.published.toLocaleTimeString()}
        </span>
        <span className="font-mono">arXiv:{paper.id}</span>
      </div>
    </div>
  );
}
