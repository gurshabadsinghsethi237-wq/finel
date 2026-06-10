import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// ─── Polling-based log stream ───────────────────────────────────────────────
// Returns the latest pipeline log entries since a given cursor timestamp.
// The frontend polls this endpoint every ~1s instead of holding an SSE
// connection open, which is incompatible with serverless cold-start platforms.

export const dynamic = 'force-dynamic';

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const pipelineId = searchParams.get('pipelineId') || 'pipeline-core-01';
  const since = searchParams.get('since') || new Date(0).toISOString();

  const supabase = getSupabase();

  if (!supabase) {
    return NextResponse.json(
      { logs: [], error: 'Supabase not configured' },
      { status: 503 }
    );
  }

  const { data, error } = await supabase
    .from('pipeline_logs')
    .select('*')
    .eq('pipeline_id', pipelineId)
    .gt('created_at', since)
    .order('created_at', { ascending: true })
    .limit(50);

  if (error) {
    return NextResponse.json(
      { logs: [], error: error.message },
      { status: 500 }
    );
  }

  return NextResponse.json({
    logs: (data || []).map((row) => ({
      type: 'log',
      timestamp: new Date(row.created_at).toLocaleTimeString('en-US', { hour12: false }),
      stage: row.stage,
      level: row.level,
      message: row.message,
      ...(row.status && { status: row.status }),
      ...(row.progress !== null && { progress: row.progress }),
      ...(row.video_url && { videoUrl: row.video_url }),
      ...(row.extra_data && { data: row.extra_data }),
    })),
  });
}
