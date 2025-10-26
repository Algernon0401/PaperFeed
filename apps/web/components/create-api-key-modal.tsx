'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'next/navigation';
import { CheckIcon, FrownIcon, Loader2 } from 'lucide-react';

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

import { createApiKeyAction, testApiKeyAction } from '~/lib/server/api-keys/api-keys-server-actions';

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

// 测试状态类型
type TestStatus = {
  state: 'idle' | 'loading' | 'success' | 'error';
  message?: string;
};

interface CreateApiKeyFormProps {
  formId: string;
  accountId: string;
}

// 内部表单组件
function CreateApiKeyForm({ formId, accountId }: CreateApiKeyFormProps) { // 接收 accountId
  const router = useRouter();
  const [submissionStatus, setSubmissionStatus] = useState<SubmissionStatus>(null);
  const [testStatus, setTestStatus] = useState<TestStatus>({ state: 'idle' });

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
    setSubmissionStatus(null); // 重置状态

    // 处理 allowedModels
    const models = data.allowedModels ? data.allowedModels.split(',').map(s => s.trim()).filter(Boolean) : [];

    try {
      // 调用 Server Action 时传递 accountId
      const result = await createApiKeyAction({
        ...data, // 包含 name, priority, customApiUrl, apiKey, notes
        allowedModels: models,
        accountId: accountId,
      });

      setSubmissionStatus({ success: true, message: result.message });
      router.refresh(); // 刷新页面数据
    } catch (error) {
      console.error('Error creating API key:', error); // 添加日志
      setSubmissionStatus({ success: false, message: (error as Error).message || 'An unexpected error occurred.' });
    }
  }

  async function handleTestKey() {
    // 重置测试和创建状态
    setTestStatus({ state: 'loading' });
    setSubmissionStatus(null);

    // 从表单获取当前输入的 apiKey 和 customApiUrl
    const apiKey = form.getValues('apiKey');
    const customApiUrl = form.getValues('customApiUrl');

    if (!apiKey) {
      setTestStatus({ state: 'error', message: 'Please enter an API Key to test.' });
      return;
    }
    if (customApiUrl && !z.string().url().safeParse(customApiUrl).success) {
      setTestStatus({ state: 'error', message: 'Please enter a valid Custom API URL.' });
      return;
    }

    try {
      const result = await testApiKeyAction({ apiKey, customApiUrl });
      setTestStatus({ state: 'success', message: result.message });
    // } catch (error: any) {
    //   setTestStatus({ state: 'error', message: error.message || 'Test failed.' });
    // }
    }catch (error) {
    const msg = error instanceof Error ? error.message : 'Test failed.';
    setTestStatus({ state: 'error', message: msg });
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
      {submissionStatus && (
        <Alert variant={submissionStatus.success ? 'success' : 'destructive'} className="mt-4">
          {submissionStatus.success ? <CheckIcon className="h-4 w-4" /> : <FrownIcon className="h-4 w-4" />}
          <AlertTitle>
            {submissionStatus.success ? 'Success!' : 'An error occurred'}
          </AlertTitle>
          <AlertDescription>
            {submissionStatus.message}
          </AlertDescription>
        </Alert>
      )}
      {/* 测试结果提示 (仅当不是 loading 时显示) */}
      {testStatus.state !== 'idle' && testStatus.state !== 'loading' && (
         <Alert variant={testStatus.state === 'success' ? 'success' : 'destructive'} className="mt-4">
           {testStatus.state === 'success' ? <CheckIcon className="h-4 w-4" /> : <FrownIcon className="h-4 w-4" />}
           <AlertTitle>
             {testStatus.state === 'success' ? 'Test Successful' : 'Test Failed'}
           </AlertTitle>
           <AlertDescription>
             {testStatus.message}
           </AlertDescription>
         </Alert>
      )}

      {/* 底部按钮 */}
      <DialogFooter className="mt-4 gap-2">
          {/* Test Key 按钮 */}
          <Button
            type="button"
            variant={'outline'}
            onClick={handleTestKey}
            disabled={testStatus.state === 'loading' || form.formState.isSubmitting} // 测试或创建中禁用
          >
            {testStatus.state === 'loading' ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : null}
            Test Key
          </Button>

          {/* Cancel/Close 按钮 */}
          <DialogClose asChild>
            <Button 
              variant={'outline'} 
              disabled={testStatus.state === 'loading' || form.formState.isSubmitting} // 测试或创建中禁用
            >
              {submissionStatus?.success ? 'Close' : 'Cancel'}
            </Button>
          </DialogClose>
          
          {/* Create Key 按钮 */}
          {!submissionStatus?.success && (
            <Button
              type={'submit'}
              form={formId}
              disabled={testStatus.state === 'loading' || form.formState.isSubmitting} // 测试或创建中禁用
            >
              {form.formState.isSubmitting ? 'Creating...' : 'Create Key'}
            </Button>
          )}
      </DialogFooter>
    </Form>
  );
}