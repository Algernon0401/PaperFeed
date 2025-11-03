'use client';

import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@kit/ui/dialog';
import { Button } from '@kit/ui/button';
import { InfoIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from "@kit/ui/alert";

function safeStringify(value: unknown) {
  try {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

function buildPreview(value: unknown, limit = 160) {
  if (value == null) return '-';
  if (typeof value === 'string') {
    return value.length > limit ? value.slice(0, limit) + '…' : value;
  }
  try {
    const s = JSON.stringify(value);
    return s.length > limit ? s.slice(0, limit) + '…' : s;
  } catch {
    return '[object]';
  }
}

export function JsonCell({ value, label = 'Details' }: { value: unknown; label?: string }) {
  const [open, setOpen] = useState(false);
  const preview = useMemo(() => buildPreview(value), [value]);
  const pretty = useMemo(() => safeStringify(value), [value]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pretty);
    } catch (e) {
    alert(`Copy failed: ${e instanceof Error ? e.message : String(e)}`);
  } };

  let kvHint: string | null = null;
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const entries = Object.entries(value as Record<string, unknown>)
      .slice(0, 3)
      .map(([k, v]) => `${k}=${typeof v === 'string' ? v : JSON.stringify(v)}`);
    if (entries.length) kvHint = entries.join('; ') + (Object.keys(value as object).length > 3 ? '; …' : '');
  }

  return (
    <div className="flex items-center gap-2">
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button size='sm' variant={'outline'}>Details</Button>
        </DialogTrigger>
        <DialogContent className="max-w-[720px]">
          <DialogHeader>
            <DialogTitle>{label}</DialogTitle>
          </DialogHeader>
          <div className="flex items-center justify-between pb-1">
            <span className="text-xs text-muted-foreground">Pretty JSON</span>
            <Button size='sm' variant={'outline'} onClick={copy}>Copy</Button>
          </div>
          <pre className="max-h-[60vh] overflow-auto rounded-md border bg-muted/50 p-3 text-xs leading-relaxed">
            {pretty}
          </pre>
        </DialogContent>
      </Dialog>
    </div>
  );
}
