-- Scoped API tokens (read, write, admin) and per-token audit logging.
CREATE TABLE IF NOT EXISTS api_tokens (
  token_id TEXT PRIMARY KEY,
  token_hash TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL CHECK (scope IN ('read', 'write', 'admin')),
  label TEXT NOT NULL DEFAULT '',
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  revoked_at INTEGER,
  last_country TEXT,
  last_colo TEXT
);

CREATE TABLE IF NOT EXISTS api_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  token_id TEXT NOT NULL,
  route TEXT NOT NULL,
  scope_required TEXT NOT NULL,
  outcome TEXT NOT NULL,
  status INTEGER NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  colo TEXT NOT NULL DEFAULT '',
  new_origin INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS api_audit_log_at ON api_audit_log (token_id, at DESC);
