'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  followTopicAction, 
  unfollowTopicAction, 
  upsertTopicWithEmbeddingAction,
  getUserTopicsAction
} from '~/lib/server/papers/actions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@kit/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@kit/ui/card';
import { ArrowRight, FileText } from 'lucide-react';
import { LoadingOverlay } from "@kit/ui/loading-overlay";
import { Button } from '@kit/ui/button';
import { Input } from '@kit/ui/input';
import { useForm } from 'react-hook-form';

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
  onAdd: (topic: { name: string }) => Promise<void>;
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      name: '',
    }
  });

  const handleSubmit = async (data: { name: string }) => {
    if (!data.name.trim()) return;

    setIsSubmitting(true);
    setError(null);
    
    try {
      await onAdd({
        name: data.name.trim(),
      });
      form.reset();
      onClose();
    } catch (error) {
      console.error('Failed to create topic:', error);
      setError(error instanceof Error ? error.message : 'Failed to create topic');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onEscapeKeyDown={(e) => e.preventDefault()}
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Create Topic</DialogTitle>
          <DialogDescription>
            Create a new research topic.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-red-800 rounded-lg text-sm">
            {error}
          </div>
        )}
        
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="name"
              rules={{ required: "Topic name is required" }}
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Topic Name</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="e.g., Machine Learning, Quantum Computing..."
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="ghost"
                onClick={onClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !form.watch('name')?.trim()}
              >
                {isSubmitting ? 'Adding...' : 'Add Topic'}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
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
    <Card>
      {/* Header with topic name and actions */}
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex-1 pr-4">
            <CardTitle className="text-xl">{topic.name}</CardTitle>
            {topic.description && (
              <CardDescription className="mt-2 text-sm leading-relaxed">
                {topic.description}
              </CardDescription>
            )}
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <Button
              variant={isFollowing ? "outline" : "default"}
              size="sm"
              onClick={handleFollowToggle}
              disabled={isLoading}
              className="min-w-20"
            >
              {isLoading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
              ) : isFollowing ? (
                "Unfollow"
              ) : (
                "Follow"
              )}
            </Button>
            <Button
              size="sm"
              onClick={() => onViewPapers(topic)}
              className="group"
            >
              View Papers
              <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
          </div>
        </div>
      </CardHeader>

      {/* Stats and metadata */}
      <CardContent className="pt-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm font-medium">{topic.paper_count} papers</span>
          </div>
          
          <div className="text-right text-xs text-muted-foreground">
            <div>Created: {topic.created_at ? new Date(topic.created_at).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            }) : 'N/A'}</div>
            <div>Updated: {topic.updated_at ? new Date(topic.updated_at).toLocaleDateString('en-US', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            }) : 'N/A'}</div>
          </div>
        </div>
      </CardContent>
    </Card>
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
      <div>
        <LoadingOverlay>
          Loading your research topics... Please wait.
        </LoadingOverlay>
      </div>
    );
  }

  return (
    <div className="space-y-8 p-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <div>
              <CardTitle className="text-2xl">My Research Topics</CardTitle>
              <CardDescription>
                {researchTopics.length} followed topics
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={refreshTopics}
                disabled={isLoading}
              >
                Refresh
              </Button>
              <Button
                onClick={() => setIsModalOpen(true)}
              >
                Add New Topic
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-4">
            <div className="flex justify-between items-center">
              <span className="text-red-800">{error}</span>
              <Button
                variant="ghost"
                onClick={refreshTopics}
                className="text-red-800 hover:text-red-900 hover:bg-red-100"
              >
                Try Again
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main Content */}
      <div className="space-y-6">
        {researchTopics.length === 0 ? (
          <Card className="text-center">
            <CardContent className="pt-6 pb-8">
              <div className="max-w-md mx-auto space-y-4">
                <CardTitle className="text-2xl">No research topics yet</CardTitle>
                <CardDescription className="text-base">
                  Start by adding your first research topic to track relevant papers and stay updated with the latest research.
                </CardDescription>
                <Button
                  onClick={() => setIsModalOpen(true)}
                  size="lg"
                  className="mt-4"
                >
                  Add First Topic
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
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
