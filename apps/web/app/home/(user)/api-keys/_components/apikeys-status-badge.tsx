import { Badge } from '@kit/ui/badge';

import { Tables } from '~/lib/database.types';

export function APIKeysStatusBadge({
  status,
}: {
  status: Tables<'openai_api_configs'>['status'];
}) {
  switch (status) {
    case 'active':
      return <Badge variant={'success'}>Open</Badge>;

    case 'inactive':
      return <Badge variant={'secondary'}>Closed</Badge>;
  }
}