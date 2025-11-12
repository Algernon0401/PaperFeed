'use client';

import { useState } from 'react';
// import { Button } from '@kit/ui/button';
import {
  Card,
  CardContent,
} from '@kit/ui/card';

interface Paper {
  id: string;
  title: string;
  link: string;
}

interface PaperActionsProps {
  paper: Paper;
  onPaperDeleted: (paperId: string) => void;
}

export function PaperActions({ paper, onPaperDeleted }: PaperActionsProps) {
  const [_loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const _handleDelete = async () => {
    if (!confirm('Are you sure you want to delete this paper?')) return;

    setLoading(true);
    setMessage(null);

    try {
      // const result = await deletePaperAction(paper.id);
      
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      setMessage({ type: 'success', text: 'Paper deleted successfully' });
      setTimeout(() => onPaperDeleted(paper.id), 1000);
    } catch (error) {
      setMessage({ 
        type: 'error', 
        text: error instanceof Error ? error.message : 'Failed to delete paper' 
      });
    } finally {
      setLoading(false);
    }
  };

  const _handleExport = () => {    
    const arxivId = paper.link.split('/').pop();
    
    // Export paper information
    const paperData = {
      title: paper.title,
      link: paper.link,
      arxivId: arxivId,
      exportedAt: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(paperData, null, 2)], { 
      type: 'application/json' 
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `paper-${arxivId || paper.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
    
    setMessage({ type: 'success', text: 'Paper exported successfully' });
  };

  return (
    <div className="space-y-3">
      {/* Action buttons */}
      {/* <div className="flex gap-2">
        <Button
          variant="default"
          size="sm"
          onClick={_handleExport}
          disabled={loading}
        >
          Export
        </Button>
        
        <Button
          variant="destructive"
          size="sm"
          onClick={_handleDelete}
          disabled={loading}
        >
          {loading ? (
            <>
              <div className="h-3 w-3 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
              Deleting...
            </>
          ) : (
            'Delete'
          )}
        </Button>
      </div> */}

      {/* Message feedback */}
      {message && (
        <Card className={
          message.type === 'success' 
            ? 'border-green-200 bg-green-50' 
            : 'border-red-200 bg-red-50'
        }>
          <CardContent className="p-2">
            <p className={
              message.type === 'success' 
                ? 'text-green-800 text-sm' 
                : 'text-red-800 text-sm'
            }>
              {message.text}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
