'use client';

import { Badge } from '@kit/ui/badge';

import { Tables } from '~/lib/database.types';

import Link from 'next/link';

interface PoolAllowlistProps {
  models: string[];
  exportHref: string;
}

export function PoolAllowlist({ models, exportHref }: PoolAllowlistProps) {
  return (
    <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center md:justify-between">
      <div>
        <div className="text-sm font-medium">Pool Allowlist</div>
        <div className="text-sm text-muted-foreground">
          Inherits platform default models.
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {models.map((model) => (
            <Badge variant={'outline'} key={model}>{model} </Badge>
          ))}
        </div>
      </div>
    </div>
  );
}
