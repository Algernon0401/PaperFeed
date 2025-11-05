'use client';

import { useState } from 'react';
import { PaperActions } from './paper-actions';

interface Paper {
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

interface PapersDataTableProps {
  initialData: {
    data: Paper[];
    count: number;
    pageSize: number;
    page: number;
    pageCount: number;
  };
}

export function PapersDataTable({ initialData }: PapersDataTableProps) {
  const [papers, setPapers] = useState(initialData.data);
  const [expandedPaperId, setExpandedPaperId] = useState<string | null>(null);

  const toggleExpand = (paperId: string) => {
    setExpandedPaperId(expandedPaperId === paperId ? null : paperId);
  };

  const handlePaperDeleted = (deletedPaperId: string) => {
    setPapers(papers.filter(paper => paper.id !== deletedPaperId));
  };

  if (papers.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-lg p-6 text-center">
        <p className="text-lg mb-2">No papers yet.</p>
        <p className="text-sm text-gray-500">Try again later.</p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6">
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-900">
          Saved Papers ({initialData.count})
        </h3>
      </div>

      <div className="space-y-4">
        {papers.map(paper => (
          <div key={paper.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white">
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
                  href={paper.pdf_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1 bg-red-600 text-white text-xs rounded hover:bg-red-700 transition-colors font-medium"
                  title="Download PDF"
                >
                  PDF
                </a>
                
                <button
                  onClick={() => toggleExpand(paper.id)}
                  className="px-3 py-1 bg-gray-100 text-gray-700 text-xs rounded hover:bg-gray-200 transition-colors font-medium"
                >
                  {expandedPaperId === paper.id ? 'Less' : 'More'}
                </button>
              </div>
            </div>

            {/* Display authors */}
            <p className="text-sm text-gray-600 mb-2">
              {paper.authors.slice(0, 5).join(', ')}
              {paper.authors.length > 5 && ` and ${paper.authors.length - 5} more`}
            </p>

            {/* Display subjects */}
            {paper.subjects.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {paper.subjects.map((subject, index) => (
                  <span
                    key={index}
                    className="px-2 py-1 text-xs rounded-full bg-blue-100 text-blue-800 border border-blue-200"
                  >
                    {subject}
                  </span>
                ))}
              </div>
            )}

            {/* Display topics associated with the paper */}
            {/* {paper.paper_topic.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-2">
                {paper.paper_topic.map(({ topic }) => (
                  <span
                    key={topic.id}
                    className="px-2 py-1 text-xs rounded-full border border-gray-300 bg-gray-100 text-gray-700"
                  >
                    {topic.name}
                  </span>
                ))}
              </div>
            )} */}

            {/* Display expanded information when toggled */}
            {expandedPaperId === paper.id && (
              <div className="mt-3 space-y-3 border-t pt-3">
                <div>
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Abstract:</h5>
                  <p className="text-sm text-gray-700 leading-relaxed">{paper.summary}</p>
                </div>
                
                {/* Paper actions (like delete) */}
                <PaperActions 
                  paper={paper}
                  onPaperDeleted={handlePaperDeleted}
                />
              </div>
            )}

            <div className="flex justify-between items-center mt-3 text-xs text-gray-500 pt-2 border-t">
              <span>Published: {new Date(paper.published).toLocaleDateString()}</span>
              <span className="font-mono capitalize">{paper.source}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination info */}
      {initialData.pageCount > 1 && (
        <div className="flex justify-between items-center mt-6 pt-4 border-t">
          <span className="text-sm text-gray-600">
            Page {initialData.page} of {initialData.pageCount}
          </span>
          <span className="text-sm text-gray-600">
            Showing {papers.length} of {initialData.count} papers
          </span>
        </div>
      )}
    </div>
  );
}
