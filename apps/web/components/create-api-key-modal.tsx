'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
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

// 表单数据的 Zod Schema
const CreateKeySchema = z.object({
  name: z.string().min(1, 'Key name is required'),
  priority: z.coerce.number().int().min(0, 'Priority must be 0 or greater'),
  customApiUrl: z.string().url('Please enter a valid URL'),
  apiKey: z.string().min(1, 'API Key is required'),
  allowedModels: z.string().optional(),
  notes: z.string().optional(),
});

type CreateKeySchema = z.infer<typeof CreateKeySchema>;

interface CreateApiKeyModalProps {
  accountId: string;
}

// 主 Modal 组件
export function CreateApiKeyModal({ accountId }: CreateApiKeyModalProps) { // 接收 accountId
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

        {/* 将 accountId 传递给内部表单组件 */}
        <CreateApiKeyForm formId={formId} accountId={accountId} />
      </DialogContent>
    </Dialog>
  );
}

// 提交状态类型
type SubmissionStatus = {
  success: boolean;
  message: string;
} | null;

interface CreateApiKeyFormProps {
  formId: string;
  accountId: string;
}

// 内部表单组件
function CreateApiKeyForm({ formId, accountId }: CreateApiKeyFormProps) { // <<<--- 修改：接收 accountId
  const router = useRouter();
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
    setStatus(null); // 重置状态

    // 处理 allowedModels
    const models = data.allowedModels ? data.allowedModels.split(',').map(s => s.trim()).filter(Boolean) : [];

    try {
      // 调用 Server Action 时传递 accountId
      const result = await createApiKeyAction({
        ...data, // 包含 name, priority, customApiUrl, apiKey, notes
        allowedModels: models,
        accountId: accountId,
      });

      setStatus({ success: true, message: result.message });
      router.refresh(); // 刷新页面数据
    } catch (error) {
      console.error('Error creating API key:', error); // 添加日志
      setStatus({ success: false, message: (error as Error).message || 'An unexpected error occurred.' });
    }
  }

  return (
    <Form {...form}>
      {/* 表单元素 */}
      <form
        id={formId}
        onSubmit={form.handleSubmit(onSubmit)}
        className="space-y-4"
      >
        <FormField
          name={'name'}
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input {...field} placeholder="Enter a name for your key" disabled={form.formState.isSubmitting} />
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
                <Input {...field} type="password" placeholder="sk-..." disabled={form.formState.isSubmitting} />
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
                  <Input {...field} type="number" disabled={form.formState.isSubmitting} />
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
                  <Input {...field} type="url" disabled={form.formState.isSubmitting} />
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
                <Input {...field} placeholder="gpt-4, gpt-3.5-turbo, ..." disabled={form.formState.isSubmitting} />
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
                <Textarea {...field} placeholder="Add any notes here..." disabled={form.formState.isSubmitting} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </form>

      {/* 状态提示 Alert */}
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

      {/* 底部按钮 */}
      <DialogFooter className="mt-4">
          <DialogClose asChild>
            <Button variant={'outline'}>
              {status?.success ? 'Close' : 'Cancel'}
            </Button>
          </DialogClose>
          
          {!status?.success && (
            <Button
              type={'submit'}
              form={formId}
              disabled={form.formState.isSubmitting}
            >
              {form.formState.isSubmitting ? 'Creating...' : 'Create Key'}
            </Button>
          )}
      </DialogFooter>
    </Form>
  );
}