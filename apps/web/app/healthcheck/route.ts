import { NextResponse } from 'next/server';

import { getSupabaseServerAdminClient } from '@kit/supabase/server-admin-client';

/**
 * Healthcheck endpoint for the web app. If this endpoint returns a 200, the web app will be considered healthy.
 * If this endpoint returns a 500, the web app will be considered unhealthy.
 * This endpoint can be used by Docker to determine if the web app is healthy and should be restarted.
 */
// export async function GET() {
//   const isDbHealthy = await getSupabaseHealthCheck();

//   return NextResponse.json({
//     services: {
//       database: isDbHealthy,
//       // add other services here
//     },
//   });
// }

export async function GET(request: Request) {
  try {
    const cid = request.headers.get('x-correlation-id') ?? crypto.randomUUID();
    const supabase = getSupabaseServerAdminClient();

    // 1) 原健康检查
    const { data, error } = await supabase
      .from('config')
      .select('billing_provider')
      .single();
    const isDbHealthy = !error && Boolean(data?.billing_provider);

    // 2) 记录一条事件日志
    const inserted = await supabase
      .from('event_log')
      .insert([
        {
          level: 'info',
          module: 'ui',
          event_type: 'ping',
          route: '/api/healthcheck',
          message: 'health check',
          request_id: cid,
        },
      ])
      .select('id, occurred_at, level, module, event_type, request_id')
      .single();

    console.log('SUPABASE_URL=', process.env.NEXT_PUBLIC_SUPABASE_URL);

    if (inserted.error) {
      return NextResponse.json(
        { ok: false, cid, step: 'insert', error: inserted.error.message },
        { status: 500 },
      );
    }

    return NextResponse.json({
      ok: true,
      cid,
      services: { database: isDbHealthy },
      inserted: inserted.data,
    });
  } catch (e: any) {
    return NextResponse.json(
      { ok: false, error: e?.message ?? String(e) },
      { status: 500 },
    );
  }
}




/**
 * Quick check to see if the database is healthy by querying the config table
 * @returns true if the database is healthy, false otherwise
 */
async function getSupabaseHealthCheck() {
  try {
    const client = getSupabaseServerAdminClient();

    const { data, error } = await client
      .from('config')
      .select('billing_provider')
      .single();

    return !error && Boolean(data?.billing_provider);
  } catch {
    return false;
  }
}

