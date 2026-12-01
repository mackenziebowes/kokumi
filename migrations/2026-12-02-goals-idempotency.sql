-- Phase 5 onboarding: goals and write idempotency tracking.
CREATE TABLE IF NOT EXISTS goals (
  name TEXT PRIMARY KEY,
  kind TEXT NOT NULL CHECK (kind IN ('page_reached', 'component_submitted', 'tool_used')),
  target TEXT NOT NULL,
  created_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY,
  route TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  response_json TEXT NOT NULL
);
