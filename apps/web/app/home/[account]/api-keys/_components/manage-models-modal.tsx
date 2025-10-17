'use client';

import * as React from 'react';
import { useMemo, useState } from 'react';

// Adjust these imports to your project paths if needed
import { Button } from '@kit/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
  DialogTrigger, DialogFooter,
} from '@kit/ui/dialog';
import { X } from 'lucide-react';

type Props = {
  accountId: string;
  canEdit?: boolean;
  children: React.ReactNode; // trigger (wrap your existing <Button>)
};

// Platform default models (customize to your platform)
const PLATFORM_DEFAULTS = [
  'gpt-4.1-mini',
  'gpt-4.1',
  'gpt-4o-mini',
  'gpt-4o',
  'o4-mini',
  'o4',
  'gpt-3.5-turbo',
];

const norm = (s: string) => s.trim().replace(/\s+/g, '');

export function ManageModelsModal({ accountId, canEdit = true, children }: Props) {
  const [allowed, setAllowed] = useState<string[]>(PLATFORM_DEFAULTS);
  const [open, setOpen] = useState(false);
  const [freeInput, setFreeInput] = useState('');

  const textValue = useMemo(() => allowed.join('\n'), [allowed]);

  const setFromTextarea = (value: string) => {
    const tokens = value
      .split(/[\n,\s,]+/)
      .map(norm)
      .filter(Boolean);

    const seen = new Set<string>();
    const uniq: string[] = [];
    tokens.forEach(t => {
      const k = t.toLowerCase();
      if (!seen.has(k)) { seen.add(k); uniq.push(t); }
    });
    setAllowed(uniq);
  };

  const addOne = (m: string) => {
    const t = norm(m);
    if (!t) return;
    if (allowed.some(a => a.toLowerCase() === t.toLowerCase())) return;
    setAllowed(prev => [...prev, t]);
    setFreeInput('');
  };

  const removeOne = (m: string) => {
    setAllowed(prev => prev.filter(x => x.toLowerCase() !== m.toLowerCase()));
  };

  const restoreDefaults = () => setAllowed(PLATFORM_DEFAULTS);

  const addFromDefaults = (m: string) => {
    if (!allowed.some(a => a.toLowerCase() === m.toLowerCase())) {
      setAllowed(prev => [...prev, m]);
    }
  };

  const onSave = async () => {
    // Call your API here once the backend is wired up
    console.log('[models/save]', { accountId, models: allowed });
    alert('Saved (front-end only). Will persist after hooking up the backend.');
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>

      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Manage pool models</DialogTitle>
          <p className="text-sm text-muted-foreground">
            Define which models this key pool can request. Leave empty to inherit the platform defaults.
          </p>
        </DialogHeader>

        {/* Allowed models (textarea) */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Allowed models</label>
          <textarea
            value={textValue}
            onChange={(e) => setFromTextarea(e.target.value)}
            placeholder="One model per line, e.g., gpt-4.1-mini"
            disabled={!canEdit}
            className="min-h-[120px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm
                       ring-offset-background placeholder:text-muted-foreground
                       focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2
                       disabled:cursor-not-allowed disabled:opacity-50"
          />
          <p className="text-xs text-muted-foreground">
            Paste or edit the list directly (newline, commas, or spaces are supported).
          </p>
        </div>

        {/* Quick add + current selections */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={freeInput}
              onChange={(e) => setFreeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addOne(freeInput);
                }
              }}
              placeholder="Quickly add a model (press Enter)"
              disabled={!canEdit}
              className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm
                         focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring
                         disabled:cursor-not-allowed disabled:opacity-50"
            />
            <Button variant="secondary" onClick={() => addOne(freeInput)} disabled={!canEdit || !freeInput.trim()}>
              Add
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            {allowed.length === 0 && (
              <span className="text-xs text-muted-foreground">Empty: will inherit platform defaults.</span>
            )}
            {allowed.map((m) => (
              <span
                key={m}
                className="inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs"
              >
                {m}
                {canEdit && (
                  <button
                    type="button"
                    onClick={() => removeOne(m)}
                    className="ml-1 rounded p-0.5 hover:bg-muted"
                    aria-label={`Remove ${m}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>

        {/* Platform defaults (click to add) */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Platform default models</label>
          <div className="flex flex-wrap gap-2">
            {PLATFORM_DEFAULTS.map((m) => {
              const exists = allowed.some(a => a.toLowerCase() === m.toLowerCase());
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => addFromDefaults(m)}
                  disabled={!canEdit || exists}
                  className={`inline-flex items-center rounded-full border px-2 py-1 text-xs ${
                    exists ? 'opacity-50 cursor-default' : 'hover:bg-muted'
                  }`}
                  title={exists ? 'Already in the allowed list' : 'Click to add to allowed models'}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="secondary" onClick={restoreDefaults} disabled={!canEdit}>
            Restore defaults
          </Button>
          <Button onClick={onSave} disabled={!canEdit}>Save model list</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
