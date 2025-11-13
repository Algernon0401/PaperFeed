'use client';

import { useMemo, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@kit/ui/dialog';
import { Button } from '@kit/ui/button';

function safeStringify(value: unknown) {
  try {
    return typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
}

export function JsonCell({ value, label = 'Details' }: { value: unknown; label?: string }) {
  const [open, setOpen] = useState(false);
  const pretty = useMemo(() => safeStringify(value), [value]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(pretty);
    } catch (e) {
    alert(`Copy failed: ${e instanceof Error ? e.message : String(e)}`);
  } };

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
