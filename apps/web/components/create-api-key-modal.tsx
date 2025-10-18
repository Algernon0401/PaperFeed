'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useParams, useRouter } from 'next/navigation';
import { CheckIcon, FrownIcon } from 'lucide-react';

import { Button } from '@kit/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@kit/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { Input } from '@kit/ui/input';
import { Textarea } from '@kit/ui/textarea';
import { Alert, AlertDescription, AlertTitle } from '@kit/ui/alert';

import { createApiKeyAction } from '~/lib/server/api-keys/api-keys-server-actions';

const CreateKeySchema = z.object({
  name: z.string().min(1, 'Key name is required'),
  priority: z.coerce.number().int().min(0, 'Priority must be 0 or greater'),
  customApiUrl: z.string().url('Please enter a valid URL'),
  apiKey: z.string().min(1, 'API Key is required'),
  allowedModels: z.string().optional(),
  notes: z.string().optional(),
});

type CreateKeySchema = z.infer<typeof CreateKeySchema>;

export function CreateApiKeyModal() {
  const formId = 'create-api-key-form';

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>+ Create key</Button>
      </DialogTrigger>

      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Create API Key</DialogTitle>
          <DialogDescription>
            Enter the details for your new API key.
          </DialogDescription>
        </DialogHeader>

        <CreateApiKeyForm formId={formId} />
      </DialogContent>
    </Dialog>
  );
}

type SubmissionStatus = {
  success: boolean;
  message: string;
} | null;

function CreateApiKeyForm(props: { formId: string }) {
  const router = useRouter();
  const params = useParams();
  const [status, setStatus] = useState<SubmissionStatus>(null);

  const form = useForm<CreateKeySchema>({
    resolver: zodResolver(CreateKeySchema),
    defaultValues: {
      name: '',
      priority: 0,
      customApiUrl: 'https://api.openai.com/v1',
      apiKey: '',
      allowedModels: '',
      notes: '',
    },
  });

  async function onSubmit(data: CreateKeySchema) {
    setStatus(null);

    const models = data.allowedModels ? data.allowedModels.split(',').map(s => s.trim()).filter(Boolean) : [];

    try {
      const result = await createApiKeyAction({
        ...data,
        allowedModels: models,
        accountSlug: params.account as string,
      });

      setStatus({ success: true, message: result.message });
      router.refresh();
    } catch (error) {
      setStatus({ success: false, message: (error as Error).message });
    }
  }

  return (
    <Form {...form}>
      <form
        id={props.formId}
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <FormField
          name={'name'}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter a name for your key" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          name={'apiKey'}
          render={({ field }) => (
            <FormItem>
              <FormLabel>API Key</FormLabel>
              <FormControl>
                <Input {...field} type="password" placeholder="sk-..." />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <div className="grid grid-cols-2 gap-4">
          <FormField
            name={'priority'}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Priority</FormLabel>
                <FormControl>
                  <Input {...field} type="number" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            name={'customApiUrl'}
            render={({ field }) => (
              <FormItem>
                <FormLabel>Custom API URL</FormLabel>
                <FormControl>
                  <Input {...field} type="url" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          name={'allowedModels'}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Allowed Models</FormLabel>
              <FormControl>
                <Input {...field} placeholder="gpt-4, gpt-3.5-turbo, ..." />
              </FormControl>
               <p className="text-xs text-muted-foreground">
                Enter model names separated by commas.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          name={'notes'}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes</FormLabel>
              <FormControl>
                <Textarea {...field} placeholder="Add any notes here..." />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>

      {status && (
        <Alert variant={status.success ? 'success' : 'destructive'} className="mt-4">
          {status.success ? <CheckIcon className="h-4 w-4" /> : <FrownIcon className="h-4 w-4" />}
          <AlertTitle>
            {status.success ? 'Success!' : 'An error occurred'}
          </AlertTitle>
          <AlertDescription>
            {status.message}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button variant={'outline'}>
              {status?.success ? 'Close' : 'Cancel'}
            </Button>
          </DialogClose>
          
          {!status?.success && (
            <Button 
              type={'submit'} 
              form={props.formId}
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? 'Creating...' : 'Create Key'}
            </Button>
          )}
      </DialogFooter>
    </Form>
  );
}