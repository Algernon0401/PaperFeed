'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  followTopicAction, 
  unfollowTopicAction, 
  upsertTopicWithEmbeddingAction,
  getUserTopicsAction
} from '~/lib/server/papers/actions';

interface ResearchTopic {
  id: string;
  name: string;
  description: string | null;
  created_at: string | null;
  updated_at: string | null;
  paper_count: number;
  is_followed: boolean;
}

function AddTopicModal({
  isOpen,
  onClose,
  onAdd,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (topic: { name: string; description?: string }) => Promise<void>;
}) {
  const [topicName, setTopicName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName.trim()) return;

    setIsSubmitting(true);
    setError(null);
    
    try {
      await onAdd({
        name: topicName.trim(),
        description: description.trim() || undefined,
      });
      setTopicName('');
      setDescription('');
      onClose();
    } catch (error) {
      console.error('Failed to create topic:', error);
      setError(error instanceof Error ? error.message : 'Failed to create topic');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-md">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Add New Research Topic</h2>
          
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
              {error}
            </div>
          )}
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="topicName" className="block text-sm font-medium text-gray-700 mb-1">
                Topic Name *
              </label>
              <input
                id="topicName"
                type="text"
                value={topicName}
                onChange={(e) => setTopicName(e.target.value)}
                placeholder="e.g., Machine Learning, Quantum Computing..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                disabled={isSubmitting}
              />
            </div>
            
            <div>
              <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                Description (Optional)
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Brief description of the research topic..."
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                disabled={isSubmitting}
              />
            </div>
            
            <div className="flex justify-end gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!topicName.trim() || isSubmitting}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? 'Adding...' : 'Add Topic'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function TopicCard({ 
  topic,
  onViewPapers,
  onFollowToggle
}: { 
  topic: ResearchTopic;
  onViewPapers: (topic: ResearchTopic) => void;
  onFollowToggle: (topicId: string, currentlyFollowed: boolean) => Promise<void>;
}) {
  const [isFollowing, setIsFollowing] = useState(topic.is_followed);
  const [isLoading, setIsLoading] = useState(false);

  const handleFollowToggle = async () => {
    setIsLoading(true);
    try {
      await onFollowToggle(topic.id, isFollowing);
      setIsFollowing(!isFollowing);
    } catch (error) {
      console.error('Failed to toggle follow:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-lg font-semibold text-gray-900 flex-1 pr-4">
          {topic.name}
        </h3>
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={handleFollowToggle}
            disabled={isLoading}
            className={`px-3 py-1 text-sm rounded-lg transition-colors font-medium ${
              isFollowing 
                ? 'bg-gray-600 text-white hover:bg-gray-700' 
                : 'bg-blue-600 text-white hover:bg-blue-700'
            } disabled:opacity-50`}
          >
            {isLoading ? '...' : isFollowing ? 'Unfollow' : 'Follow'}
          </button>
          <button
            onClick={() => onViewPapers(topic)}
            className="px-4 py-1 bg-green-600 text-white text-sm rounded-lg hover:bg-green-700 transition-colors font-medium"
          >
            View Papers
          </button>
        </div>
      </div>
      
      {topic.description && (
        <p className="text-gray-600 mb-4 text-sm leading-relaxed">
          {topic.description}
        </p>
      )}
      
      <div className="flex justify-between items-center text-xs text-gray-500">
        <div className="space-y-1">
          <div>Papers: {topic.paper_count}</div>
          <div className={`px-2 py-1 rounded-full text-xs ${
            topic.is_followed 
              ? 'bg-green-100 text-green-800 border border-green-200' 
              : 'bg-gray-100 text-gray-600 border border-gray-200'
          }`}>
            {topic.is_followed ? 'Following' : 'Not Following'}
          </div>
        </div>
        <div className="space-y-1 text-right">
          <div>Created: {topic.created_at ? new Date(topic.created_at).toLocaleDateString() : 'N/A'}</div>
          <div>Updated: {topic.updated_at ? new Date(topic.updated_at).toLocaleDateString() : 'N/A'}</div>
        </div>
      </div>
    </div>
  );
}

interface TopicsDashboardProps {
  initialTopics?: ResearchTopic[];
}

export function TopicsDashboard({ initialTopics = [] }: TopicsDashboardProps) {
  const router = useRouter();
  const [researchTopics, setResearchTopics] = useState<ResearchTopic[]>(initialTopics);
  const [isLoading, setIsLoading] = useState(initialTopics.length === 0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (hasLoaded || initialTopics.length > 0) {
      setIsLoading(false);
      return;
    }

    const loadTopics = async () => {
      try {
        setIsLoading(true);
        setError(null);
        
        const result = await getUserTopicsAction();
        if (!result.success) {
          throw new Error(result.error || 'Failed to load topics');
        }

        setResearchTopics(result.data || []);
        setHasLoaded(true);
      } catch (error) {
        console.error('Failed to load topics:', error);
        setError(error instanceof Error ? error.message : 'Failed to load topics');
      } finally {
        setIsLoading(false);
      }
    };

    loadTopics();
  }, [initialTopics, hasLoaded]);

  const handleAddTopic = async (newTopicData: { name: string; description?: string }) => {
    const result = await upsertTopicWithEmbeddingAction(newTopicData.name, newTopicData.description);
    if (!result.success) {
      throw new Error(result.error || 'Failed to create topic');
    }

    if (result.data) {
      const newTopic: ResearchTopic = {
        ...result.data,
        paper_count: 0,
        is_followed: true
      };
      setResearchTopics(prev => [...prev, newTopic]);
    }
  };

  const handleViewPapers = (topic: ResearchTopic) => {
    router.push(`/home/papers?topic=${encodeURIComponent(topic.name)}`);
  };

  const handleFollowToggle = async (topicId: string, currentlyFollowed: boolean) => {
    try {
      if (currentlyFollowed) {
        const result = await unfollowTopicAction(topicId);
        if (!result.success) {
          throw new Error(result.error || 'Failed to unfollow topic');
        }
        setResearchTopics(prev => prev.filter(topic => topic.id !== topicId));
      } else {
        const result = await followTopicAction(topicId);
        if (!result.success) {
          throw new Error(result.error || 'Failed to follow topic');
        }
      }
    } catch (error) {
      console.error('Failed to toggle follow:', error);
      throw error;
    }
  };

  const refreshTopics = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await getUserTopicsAction();
      if (result.success) {
        setResearchTopics(result.data || []);
      } else {
        throw new Error(result.error || 'Failed to refresh topics');
      }
    } catch (error) {
      console.error('Failed to refresh topics:', error);
      setError(error instanceof Error ? error.message : 'Failed to refresh topics');
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading your research topics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-gray-200 rounded-lg p-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Research Topics</h1>
            <p className="text-gray-600 mt-1">
              {researchTopics.length} followed topics
            </p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={refreshTopics}
              disabled={isLoading}
              className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Refresh
            </button>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Add New Topic
            </button>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-800 rounded-lg p-4">
          <div className="flex justify-between items-center">
            <span>{error}</span>
            <button
              onClick={refreshTopics}
              className="text-red-800 hover:text-red-900 font-medium"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="space-y-8">
        {researchTopics.length === 0 ? (
          <div className="text-center py-16 bg-white border border-gray-200 rounded-lg">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">No research topics yet</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Start by adding your first research topic to track relevant papers and stay updated with the latest research.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-lg"
            >
              Add First Topic
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {researchTopics.map((topic) => (
              <TopicCard
                key={topic.id}
                topic={topic}
                onViewPapers={handleViewPapers}
                onFollowToggle={handleFollowToggle}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Topic Modal */}
      <AddTopicModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onAdd={handleAddTopic}
      />
    </div>
  );
}
