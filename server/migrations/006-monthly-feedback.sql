CREATE TABLE monthly_feedback_reports (
  month TEXT PRIMARY KEY,
  status TEXT NOT NULL CHECK (status IN ('working', 'ready', 'failed')),
  lease_token TEXT,
  lease_until TIMESTAMPTZ,
  recipes JSONB,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
