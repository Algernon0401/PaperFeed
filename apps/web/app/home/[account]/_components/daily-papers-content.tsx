'use client';

import { useState, useEffect } from 'react';
import { ArxivPaper, arxivService } from '~/lib/arxiv/arxiv-api';
import { OpenAlexWork, openAlexService } from '~/lib/openalex/openalex-api';

// --- Unified Paper Interface and Type Guards ---

type PaperSource = 'arXiv' | 'OpenAlex';

// A unified interface to represent papers from any source
interface Paper {
  id: string;
  title: string;
  authors: string[];
  summary: string;
  link: string;
  pdfUrl: string | null;
  categories: string[];
  published: Date;
  source: PaperSource;
}

// --- Mapping Functions ---

// Converts an ArxivPaper to the unified Paper format
function mapArxivToPaper(arxivPaper: ArxivPaper): Paper {
  return {
    ...arxivPaper,
    source: 'arXiv',
  };
}

// Converts an OpenAlexWork to the unified Paper format
function mapOpenAlexToPaper(openAlexWork: OpenAlexWork): Paper {
  return {
    id: openAlexWork.id,
    title: openAlexWork.title,
    authors: openAlexWork.authors,
    summary: openAlexWork.summary,
    link: openAlexWork.link,
    pdfUrl: openAlexWork.pdfUrl,
    categories: openAlexWork.concepts.map(c => c.display_name),
    published: new Date(openAlexWork.publicationDate),
    source: 'OpenAlex',
  };
}


// --- Constants ---
const DAILY_TOPICS = [
  'artificial intelligence',
  'machine learning', 
  'computer vision',
  'natural language processing',
  'deep learning',
  'reinforcement learning',
  'neural networks',
  'data science'
];

const DATA_SOURCES: PaperSource[] = ['arXiv', 'OpenAlex'];


// --- Main Component ---

export function DailyPapersContent() {
  const [selectedTopic, setSelectedTopic] = useState(DAILY_TOPICS[0]);
  const [papers, setPapers] = useState<Paper[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchDate, setSearchDate] = useState(new Date());
  const [source, setSource] = useState<PaperSource>('arXiv');

  useEffect(() => {
    async function fetchPapers() {
      try {
        setLoading(true);
        setError(null);
        
        let fetchedPapers: Paper[] = [];

        if (source === 'arXiv') {
          // --- arXiv Fetching Logic ---
          if (!searchDate) {
            setError('No date selected');
            setLoading(false);
            return;
          }
          const date = typeof searchDate === 'string' ? new Date(searchDate) : searchDate;
          const dateStr = date.toISOString().slice(0, 10).replace(/-/g, '');
          const dateQuery = `submittedDate:[${dateStr}000000 TO ${dateStr}235959]`;
          const fullQuery = `${selectedTopic} AND ${dateQuery}`;
          
          const arxivPapers = await arxivService.searchPapers(fullQuery, 25);
          fetchedPapers = arxivPapers.map(mapArxivToPaper);

        } else if (source === 'OpenAlex') {
          // --- OpenAlex Fetching Logic ---
          // OpenAlex API fetches the latest, so we don't use the date
          const openAlexWorks = await openAlexService.searchWorksByTopic(selectedTopic);
          fetchedPapers = openAlexWorks.map(mapOpenAlexToPaper);
        }
        
        setPapers(fetchedPapers);

      } catch (err) {
        setError(err instanceof Error ? err.message : `Failed to fetch papers from ${source}`);
      } finally {
        setLoading(false);
      }
    }
    
    fetchPapers();
  }, [selectedTopic, searchDate, source]);

  const handlePreviousDay = () => {
    setSearchDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() - 1);
      return newDate;
    });
  };

  const handleNextDay = () => {
    setSearchDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(newDate.getDate() + 1);
      return newDate;
    });
  };

  const isToday = searchDate.toDateString() === new Date().toDateString();

  return (
    <div className="space-y-6">
      {/* Head */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Daily Papers</h2>
            <p className="text-gray-600 mt-1">
              Latest research from {source}
            </p>
          </div>
          
          {/* Date Navigator (arXiv only) */}
          {source === 'arXiv' && (
            <div className="flex items-center gap-4">
              <button
                onClick={handlePreviousDay}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                ← Previous
              </button>
              <div className="text-center">
                <div className="text-lg font-semibold text-gray-900">
                  {searchDate.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                </div>
                {isToday && <div className="text-sm text-green-600 font-medium">Today</div>}
              </div>
              <button
                onClick={handleNextDay}
                disabled={isToday}
                className={`px-4 py-2 border border-gray-300 rounded-lg transition-colors ${isToday ? 'text-gray-400 cursor-not-allowed' : 'hover:bg-gray-50'}`}
              >
                Next →
              </button>
            </div>
          )}
        </div>

        {/* Data Source Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">Data Source:</label>
          <div className="flex flex-wrap gap-2">
            {DATA_SOURCES.map((sourceName) => (
              <button
                key={sourceName}
                onClick={() => setSource(sourceName)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  source === sourceName
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {sourceName}
              </button>
            ))}
          </div>
        </div>

        {/* Topic Selector */}
        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-700 mb-3">Research Topics:</label>
          <div className="flex flex-wrap gap-2">
            {DAILY_TOPICS.map((topic) => (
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

        {/* Search Status */}
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            Showing papers for <strong>"{selectedTopic}"</strong> from <strong>{source}</strong>
            {source === 'arXiv' && ` on `}
            {source === 'arXiv' && <strong>{searchDate.toLocaleDateString()}</strong>}
          </p>
        </div>
      </div>

      {/* Paper List */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            <span className="ml-3 text-gray-600">Loading papers...</span>
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4">
            <p className="text-red-800">Error: {error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm"
            >
              Retry
            </button>
          </div>
        ) : papers.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            <div className="text-4xl mb-4">📄</div>
            <p className="text-lg mb-2">No papers found</p>
            <p className="text-sm">Try selecting a different topic or date.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-semibold text-gray-900">
                {papers.length} Papers Found
              </h3>
              <div className="text-sm text-gray-500">
                Sorted by publication date
              </div>
            </div>

            {papers.map((paper) => (
              <PaperCard key={`${paper.source}-${paper.id}`} paper={paper} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// --- Paper Card Component ---

function PaperCard({ paper }: { paper: Paper }) {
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
          {paper.pdfUrl && (
            <a
              href={paper.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors font-medium"
              title="Download PDF"
            >
              PDF
            </a>
          )}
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
            <p className="text-sm text-gray-700 leading-relaxed">
              {paper.summary}
            </p>
          </div>
          
          <div>
            <h5 className="text-sm font-medium text-gray-700 mb-2">Categories:</h5>
            <div className="flex flex-wrap gap-2">
              {paper.categories.map((category) => (
                <span 
                  key={category} 
                  className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded capitalize"
                >
                  {category.split('.').pop()}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex justify-between items-center mt-3 text-xs text-gray-500 pt-2 border-t">
        <span>Published: {paper.published.toLocaleDateString()}</span>
        <span className="font-mono">{paper.source}:{paper.id}</span>
      </div>
    </div>
  );
}