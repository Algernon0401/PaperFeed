import { Badge } from '@kit/ui/badge';

import { Tables } from '~/lib/database.types';

export function APIKeysStatusBadge({
  status,
}: {
  status: Tables<'openai_api_configs'>['status'];
}) {
  switch (status) {
    case 'active':
      return <Badge variant={'success'}>Active</Badge>;

    case 'inactive':
      return <Badge variant={'secondary'}>Inactive</Badge>;
  }
}