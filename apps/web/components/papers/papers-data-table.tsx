'use client';

import { useState } from 'react';
import { PaperActions } from './paper-actions';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardFooter,
  CardTitle,
} from '@kit/ui/card';
import { Button } from '@kit/ui/button';
import { Badge } from '@kit/ui/badge';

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
      <Card className="text-center">
        <CardContent className="pt-6 pb-8">
          <CardTitle className="text-lg">No papers yet.</CardTitle>
          <CardDescription>
            Please try again later.
          </CardDescription>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">
          Saved Papers ({initialData.count})
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {papers.map(paper => (
          <Card key={paper.id} className="p-4 hover:shadow-md transition-shadow">
            <CardContent className="p-0 space-y-3">
              <div className="flex justify-between items-start gap-4">
                <h4 className="font-semibold text-foreground flex-1 text-lg leading-tight">
                  <a
                    href={paper.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="hover:text-primary transition-colors"
                  >
                    {paper.title}
                  </a>
                </h4>
                
                <div className="flex gap-2 flex-shrink-0">
                  <Button
                    variant="default"
                    size="sm"
                    asChild
                  >
                    <a
                      href={paper.pdf_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Download PDF"
                    >
                      PDF
                    </a>
                  </Button>
                  
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleExpand(paper.id)}
                  >
                    {expandedPaperId === paper.id ? 'Less' : 'More'}
                  </Button>
                </div>
              </div>

              <p className="text-sm text-muted-foreground">
                {paper.authors.slice(0, 5).join(', ')}
                {paper.authors.length > 5 && ` and ${paper.authors.length - 5} more`}
              </p>

              {paper.subjects.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {paper.subjects.map((subject, index) => (
                    <Badge
                      key={index}
                      variant="secondary"
                      className="text-xs"
                    >
                      {subject}
                    </Badge>
                  ))}
                </div>
              )}

              {expandedPaperId === paper.id && (
                <div className="space-y-4 border-t pt-4">
                  <div>
                    <h5 className="text-sm font-medium text-foreground mb-2">Abstract:</h5>
                    <p className="text-sm text-muted-foreground leading-relaxed">{paper.summary}</p>
                  </div>
                  
                  <PaperActions 
                    paper={paper}
                    onPaperDeleted={handlePaperDeleted}
                  />
                </div>
              )}

              <div className="flex justify-between items-center text-sm text-muted-foreground pt-3 border-t">
                <span>Published: {new Date(paper.published).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric'
                })}</span>
                <span className="font-mono capitalize">{paper.source}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </CardContent>

      {initialData.pageCount > 1 && (
        <CardFooter className="flex justify-between items-center text-sm text-muted-foreground pt-4 border-t">
          <span>
            Page {initialData.page} of {initialData.pageCount}
          </span>
          <span>
            Showing {papers.length} of {initialData.count} papers
          </span>
        </CardFooter>
      )}
    </Card>
  );
}
