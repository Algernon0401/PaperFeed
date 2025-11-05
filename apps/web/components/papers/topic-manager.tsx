'use client';

import { useState, useEffect } from 'react';
import { updateTeamTopicAction, getTeamTopicAction } from '~/lib/server/papers/actions';

interface TopicManagerProps {
  account: string;
  currentTopic: string;
  onTopicChange: (topic: string) => void;
}

export function TopicManager({ account, currentTopic, onTopicChange }: TopicManagerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [topic, setTopic] = useState(currentTopic);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Update when the currentTopic changes
  useEffect(() => {
    setTopic(currentTopic);
  }, [currentTopic]);

  const handleSaveTopic = async () => {
    if (!topic.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await updateTeamTopicAction(account, topic.trim());
      
      if (result.success) {
        onTopicChange(topic.trim());
        setIsEditing(false);
      } else {
        setError(result.error || 'Failed to update topic');
      }
    } catch (error) {
      console.error('Failed to update topic:', error);
      setError('An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
    setTopic(currentTopic);
    setError(null);
  };

  if (isEditing) {
    return (
      <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold mb-2">Set Team Research Topic</h3>
        <div className="flex gap-2 mb-2">
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter team research topic..."
            className="flex-1 px-3 py-2 border rounded-md"
            disabled={isLoading}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSaveTopic();
              }
            }}
          />
          <button
            onClick={handleSaveTopic}
            disabled={isLoading || !topic.trim()}
            className="px-4 py-2 bg-blue-600 text-white rounded-md disabled:opacity-50"
          >
            {isLoading ? 'Saving...' : 'Save'}
          </button>
          <button
            onClick={handleCancel}
            disabled={isLoading}
            className="px-4 py-2 bg-gray-300 rounded-md"
          >
            Cancel
          </button>
        </div>
        {error && (
          <p className="text-red-600 text-sm">{error}</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-gray-50 p-4 rounded-lg border">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Team Research Topic</h3>
          <p className="text-gray-600">
            {topic ? `Current topic: ${topic}` : 'No research topic set yet'}
          </p>
        </div>
        <button
          onClick={() => setIsEditing(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700"
        >
          {topic ? 'Edit Topic' : 'Set Topic'}
        </button>
      </div>
    </div>
  );
}
