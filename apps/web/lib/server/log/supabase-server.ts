// lib/server/log/supabase-server.ts
import { createClient } from '@supabase/supabase-js';
import { headers } from 'next/headers';

export async function getSupabaseServerClient() {
  const h = await headers();
  const rid = h.get('x-correlation-id') ?? '';

  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { 
      global: { headers: { 'x-correlation-id': rid } },
    }
  );
}