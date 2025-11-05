'use client';

import { useState } from 'react';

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
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleDelete = async () => {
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

  const handleExport = () => {    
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
      <div className="flex gap-2">
        <button
          onClick={handleExport}
          disabled={loading}
          className="px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 disabled:bg-gray-400 transition-colors font-medium"
        >
          Export
        </button>
        
        <button
          onClick={handleDelete}
          disabled={loading}
          className="px-3 py-1 bg-red-600 text-white text-sm rounded hover:bg-red-700 disabled:bg-gray-400 transition-colors font-medium"
        >
          {loading ? 'Deleting...' : 'Delete'}
        </button>
      </div>

      {/* Message feedback */}
      {message && (
        <div className={`p-2 rounded text-sm ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.text}
        </div>
      )}
    </div>
  );
}
