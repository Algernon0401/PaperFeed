import { getSupabaseServerClient } from './supabase-server';
import { headers } from 'next/headers';

type LogEventArgs = {
  level: 'error'|'warn'|'info';
  module: 'api_keys'|'daily_paper'|'auth'|'ui'|string;
  event_type: string;
  entity_table?: string;
  entity_id?: string;
  account_id?: string;
  actor_user_id?: string | null;
  route?: string;
  message?: string;
  context?: Record<string, unknown>;
};

export async function logEvent(args: LogEventArgs) {
  const supabase = await getSupabaseServerClient();
  const h = await headers();
  const rid = h.get('x-correlation-id') ?? null;
  const { error } = await supabase.from('event_log').insert([{
    request_id: rid,
    level: args.level,
    module: args.module,
    event_type: args.event_type,
    entity_table: args.entity_table ?? null,
    entity_id: args.entity_id ?? null,
    account_id: args.account_id ?? null,
    actor_user_id: args.actor_user_id ?? null,
    route: args.route ?? null,
    message: args.message ?? null,
    context: args.context ?? null,
  }]);
  if (error) {
    // 防御性打印，避免递归写日志
    console.error('logEvent failed:', error);
  }
}
