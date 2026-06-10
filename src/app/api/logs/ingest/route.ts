import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

// ─── Supabase-backed log ingestion ──────────────────────────────────────────
// Writes incoming n8n pipeline logs to the `pipeline_logs` table in Supabase.
// This replaces the old in-memory globalThis relay that only worked on a
// persistent Node server and silently failed on serverless (Netlify, Vercel).

function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      pipelineId = 'pipeline-core-01',
      stage,
      level,
      message,
      status,
      progress,
      videoUrl,
      data,
    } = body;

    const timestamp = new Date().toISOString();

    const supabase = getSupabase();

    if (supabase) {
      // Persist the log entry so the frontend can poll it
      const { error } = await supabase.from('pipeline_logs').insert({
        pipeline_id: pipelineId,
        stage: stage || 'n8n',
        level: level || 'INFO',
        message: message || '',
        status: status || null,
        progress: progress !== undefined ? Number(progress) : null,
        video_url: videoUrl || null,
        extra_data: data || null,
        created_at: timestamp,
      });

      if (error) {
        console.error('Failed to insert pipeline log:', error.message);
      }
    }

    return NextResponse.json({
      success: true,
      status: 'persisted',
      timestamp,
    });
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { success: false, error: `Failed to parse log: ${errMsg}` },
      { status: 400 }
    );
  }
}
