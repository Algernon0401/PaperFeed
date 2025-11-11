'use client';

import { useState, useEffect } from 'react';
import { updateTeamTopicAction, getTeamTopicAction } from '~/lib/server/papers/actions';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@kit/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { Button } from '@kit/ui/button';
import { Input } from '@kit/ui/input';
import { useForm } from 'react-hook-form';

interface TopicManagerProps {
  account: string;
  currentTopic: string;
  onTopicChange: (topic: string) => void;
}

export function TopicManager({ account, currentTopic, onTopicChange }: TopicManagerProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm({
    defaultValues: {
      topic: currentTopic,
    }
  });

  // Update form when the currentTopic changes
  useEffect(() => {
    form.reset({ topic: currentTopic });
  }, [currentTopic, form]);

  const handleSaveTopic = async (data: { topic: string }) => {
    if (!data.topic.trim()) return;
    
    setIsLoading(true);
    setError(null);
    
    try {
      const result = await updateTeamTopicAction(account, data.topic.trim());
      
      if (result.success) {
        onTopicChange(data.topic.trim());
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
    form.reset({ topic: currentTopic });
    setError(null);
  };

  if (isEditing) {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Set Team Research Topic</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(handleSaveTopic)} className="space-y-3">
              <div className="flex gap-2 items-end">
                <FormField
                  control={form.control}
                  name="topic"
                  rules={{ required: "Topic name is required" }}
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormLabel>Topic Name</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="Enter team research topic..."
                          {...field}
                          disabled={isLoading}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <div className="flex gap-2">
                  <Button
                    type="submit"
                    disabled={isLoading}
                  >
                    {isLoading ? 'Saving...' : 'Save'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleCancel}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
              
              {error && (
                <p className="text-red-600 text-sm">{error}</p>
              )}
            </form>
          </Form>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">Team Research Topic</CardTitle>
            <CardDescription>
              {currentTopic ? `Current topic: ${currentTopic}` : 'No research topic set yet'}
            </CardDescription>
          </div>
          <Button
            onClick={() => setIsEditing(true)}
          >
            {currentTopic ? 'Edit Topic' : 'Set Topic'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
