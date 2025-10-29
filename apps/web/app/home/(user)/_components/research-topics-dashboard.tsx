'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

interface ResearchTopic {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  paperCount: number;
  lastUpdated: Date;
  createdBy: string;
}

// Add Topic Modal Component
function AddTopicModal({
  isOpen,
  onClose,
  onAdd,
}: {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (topic: Omit<ResearchTopic, 'id' | 'createdAt' | 'lastUpdated' | 'paperCount'>) => void;
}) {
  const [topicName, setTopicName] = useState('');
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!topicName.trim()) return;

    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      onAdd({
        name: topicName.trim(),
        description: description.trim(),
        createdBy: 'current-user',
      });
      setTopicName('');
      setDescription('');
      setIsSubmitting(false);
      onClose();
    }, 500);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg w-full max-w-md">
        <div className="p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Add New Research Topic</h2>
          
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

// Topic Card Component
function TopicCard({ 
  topic,
  onViewPapers 
}: { 
  topic: ResearchTopic;
  onViewPapers: (topic: ResearchTopic) => void;
}) {
  return (
    <div className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-3">
        <h3 className="text-lg font-semibold text-gray-900 flex-1 pr-4">
          {topic.name}
        </h3>
        <button
          onClick={() => onViewPapers(topic)}
          className="px-4 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 transition-colors font-medium"
        >
          View Papers
        </button>
      </div>
      
      {topic.description && (
        <p className="text-gray-600 mb-4 text-sm leading-relaxed">
          {topic.description}
        </p>
      )}
      
      <div className="flex justify-between items-center text-xs text-gray-500">
        <div className="space-y-1">
          <div>Papers: {topic.paperCount}</div>
        </div>
        <div className="space-y-1 text-right">
          <div>Created: {topic.createdAt.toLocaleDateString()}</div>
          <div>Updated: {topic.lastUpdated.toLocaleDateString()}</div>
        </div>
      </div>
    </div>
  );
}

interface ResearchTopicsDashboardProps {
}

export function ResearchTopicsDashboard({}: ResearchTopicsDashboardProps) {
  const router = useRouter();
  const [researchTopics, setResearchTopics] = useState<ResearchTopic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Mock data - in real app, this would come from an API
  useEffect(() => {
    const loadUserData = async () => {
      // Simulate API call
      setTimeout(() => {
        setResearchTopics([
          {
            id: 'topic-1',
            name: 'Artificial Intelligence',
            description: 'Research on AI algorithms and applications',
            createdAt: new Date('2024-01-15'),
            lastUpdated: new Date('2024-03-20'),
            paperCount: 156,
            createdBy: 'current-user'
          },
          {
            id: 'topic-2',
            name: 'Computer Vision',
            description: 'Advances in computer vision',
            createdAt: new Date('2024-02-01'),
            lastUpdated: new Date('2024-03-23'),
            paperCount: 89,
            createdBy: 'current-user'
          }
        ]);
        setIsLoading(false);
      }, 1000);
    };

    loadUserData();
  }, []);

  const handleAddTopic = (newTopicData: Omit<ResearchTopic, 'id' | 'createdAt' | 'lastUpdated' | 'paperCount'>) => {
    const newTopic: ResearchTopic = {
      ...newTopicData,
      id: `topic-${Date.now()}`,
      createdAt: new Date(),
      lastUpdated: new Date(),
      paperCount: 0
    };

    setResearchTopics([...researchTopics, newTopic]);
  };

  const handleViewPapers = (topic: ResearchTopic) => {
    router.push(`/home/papers?topic=${encodeURIComponent(topic.name)}`);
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
              {researchTopics.length} research topics
            </p>
          </div>
          <button
            onClick={() => setIsModalOpen(true)}
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Add New Topic
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-6">
        {researchTopics.length === 0 ? (
          // Empty state
          <div className="text-center py-16 bg-white border border-gray-200 rounded-lg">
            <div className="text-6xl mb-6">🔬</div>
            <h2 className="text-2xl font-bold text-gray-900 mb-4">No research topics yet</h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Start by adding your first research topic to track relevant papers and stay updated with the latest research.
            </p>
            <button
              onClick={() => setIsModalOpen(true)}
              className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium text-lg"
            >
              Add Your First Topic
            </button>
          </div>
        ) : (
          // Topics grid
          <>
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-2">Research Topics</h2>
              <p className="text-gray-600">
                Click "View Papers" to explore papers for each topic
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {researchTopics.map((topic) => (
                <TopicCard
                  key={topic.id}
                  topic={topic}
                  onViewPapers={handleViewPapers}
                />
              ))}
            </div>
          </>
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
