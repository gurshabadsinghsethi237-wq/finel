-- ─── Pipeline Logs Table ──────────────────────────────────────────────────
-- Stores real-time log entries emitted by n8n during pipeline execution.
-- The /api/logs/ingest endpoint writes here; the frontend polls
-- /api/logs/stream to read new entries since a cursor timestamp.
--
-- Run this in your Supabase SQL Editor (Dashboard → SQL Editor → New query).

CREATE TABLE IF NOT EXISTS pipeline_logs (
  id          BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  pipeline_id TEXT        NOT NULL DEFAULT 'pipeline-core-01',
  stage       TEXT        NOT NULL DEFAULT 'n8n',
  level       TEXT        NOT NULL DEFAULT 'INFO',
  message     TEXT        NOT NULL DEFAULT '',
  status      TEXT,
  progress    SMALLINT,
  video_url   TEXT,
  extra_data  JSONB,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Index for the polling query: filter by pipeline + cursor scan on created_at
CREATE INDEX IF NOT EXISTS idx_pipeline_logs_pipeline_created
  ON pipeline_logs (pipeline_id, created_at);

-- Enable Row Level Security but allow public insert + select
-- (the anon key needs access from both the n8n webhook and the browser)
ALTER TABLE pipeline_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public insert" ON pipeline_logs
  FOR INSERT TO anon WITH CHECK (true);

CREATE POLICY "Allow public select" ON pipeline_logs
  FOR SELECT TO anon USING (true);

-- Optional: auto-prune logs older than 7 days to keep the table lean.
-- Requires the pg_cron extension (enabled by default on Supabase Pro).
-- SELECT cron.schedule(
--   'prune-pipeline-logs',
--   '0 3 * * *',  -- every day at 3 AM UTC
--   $$DELETE FROM pipeline_logs WHERE created_at < now() - interval '7 days'$$
-- );
