-- Config scope, goal ladders, and change markers.
-- SQLite cannot alter a CHECK. Rebuild api_tokens so scope may be 'config'.
CREATE TABLE api_tokens_v2 (
  token_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL CHECK (scope IN ('read', 'write', 'admin', 'config')),
  label TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  revoked_at INTEGER,
  last_country TEXT,
  last_colo TEXT
);
INSERT INTO api_tokens_v2 (token_id, token_hash, scope, label, created_at, expires_at, revoked_at, last_country, last_colo)
SELECT token_id, token_hash, scope, label, created_at, expires_at, revoked_at, last_country, last_colo FROM api_tokens;
DROP TABLE api_tokens;
ALTER TABLE api_tokens_v2 RENAME TO api_tokens;

CREATE TABLE IF NOT EXISTS goal_ladders (
  name TEXT PRIMARY KEY,
  steps_json TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS change_markers (
  id TEXT PRIMARY KEY,
  note TEXT NOT NULL,
  path TEXT NOT NULL DEFAULT '',
  at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS change_markers_at ON change_markers (at DESC);
