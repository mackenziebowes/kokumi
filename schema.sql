CREATE TABLE IF NOT EXISTS hits (
  day TEXT NOT NULL, path TEXT NOT NULL, kind TEXT NOT NULL,
  ref TEXT NOT NULL, referrer_host TEXT NOT NULL,
  audience TEXT NOT NULL, operator TEXT NOT NULL, product TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, path, kind, ref, referrer_host, audience, operator, product)
);
CREATE TABLE IF NOT EXISTS internal_hits (
  day TEXT NOT NULL, path TEXT NOT NULL, from_path TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (day, path, from_path)
);
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL, path TEXT NOT NULL, ref TEXT NOT NULL, referrer_host TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (day, path, ref, referrer_host)
);
CREATE TABLE IF NOT EXISTS views (
  view TEXT PRIMARY KEY, day TEXT NOT NULL, at INTEGER NOT NULL, path TEXT NOT NULL,
  ref TEXT NOT NULL, referrer_host TEXT NOT NULL, screen TEXT NOT NULL, language TEXT NOT NULL,
  ip TEXT, visitor TEXT, country TEXT NOT NULL,
  visible_ms INTEGER NOT NULL DEFAULT 0, deepest_scroll INTEGER NOT NULL DEFAULT 0,
  device TEXT CHECK (device IS NULL OR device IN ('phone', 'desktop'))
);
CREATE INDEX IF NOT EXISTS views_day ON views (day);
CREATE INDEX IF NOT EXISTS views_visitor ON views (visitor);
CREATE TABLE IF NOT EXISTS component_events (
  view TEXT NOT NULL, day TEXT NOT NULL, path TEXT NOT NULL, component TEXT NOT NULL, area TEXT NOT NULL, section TEXT NOT NULL,
  kind TEXT NOT NULL, n INTEGER NOT NULL, ms INTEGER NOT NULL,
  PRIMARY KEY (view, component, area, section, kind)
);
CREATE INDEX IF NOT EXISTS component_events_day ON component_events (day, path);
CREATE TABLE IF NOT EXISTS tool_events (
  day TEXT NOT NULL, at INTEGER NOT NULL, tool TEXT NOT NULL, input TEXT NOT NULL,
  outcome TEXT NOT NULL, verdict TEXT NOT NULL, turnstile TEXT NOT NULL,
  audience TEXT NOT NULL, operator TEXT NOT NULL, product TEXT NOT NULL, visitor TEXT, country TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tool_events_day ON tool_events (day, tool);
CREATE TABLE IF NOT EXISTS posts (
  path TEXT PRIMARY KEY, title TEXT, published_at TEXT,
  label TEXT CHECK (label IS NULL OR label IN ('post', 'product', 'offer'))
);
CREATE TABLE IF NOT EXISTS api_tokens (
  token_id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE,
  scope TEXT NOT NULL CHECK (scope IN ('read', 'write', 'admin', 'config')),
  label TEXT NOT NULL DEFAULT '', created_at INTEGER NOT NULL,
  expires_at INTEGER, revoked_at INTEGER, last_country TEXT, last_colo TEXT
);
CREATE TABLE IF NOT EXISTS api_audit_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER NOT NULL, token_id TEXT NOT NULL,
  route TEXT NOT NULL, scope_required TEXT NOT NULL, outcome TEXT NOT NULL, status INTEGER NOT NULL,
  country TEXT NOT NULL DEFAULT '', colo TEXT NOT NULL DEFAULT '', new_origin INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS api_audit_log_at ON api_audit_log (token_id, at DESC);
CREATE TABLE IF NOT EXISTS geo_hits (
  day TEXT NOT NULL, country TEXT NOT NULL, region TEXT NOT NULL, city TEXT NOT NULL, n INTEGER NOT NULL,
  PRIMARY KEY (day, country, region, city)
);
CREATE TABLE IF NOT EXISTS goals (
  name TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('page_reached', 'component_submitted', 'tool_used')),
  target TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS idempotency_keys (
  key TEXT PRIMARY KEY, route TEXT NOT NULL, created_at INTEGER NOT NULL, response_json TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS leads (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('contact')),
  email TEXT NOT NULL, payload_json TEXT NOT NULL, created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS leads_created_at ON leads (created_at DESC);

CREATE TABLE IF NOT EXISTS campaign_links (
  channel TEXT NOT NULL, slug TEXT NOT NULL, target_path TEXT NOT NULL,
  utm_source TEXT NOT NULL DEFAULT '', utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '', utm_content TEXT NOT NULL DEFAULT '',
  utm_term TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (channel, slug)
);
CREATE TABLE IF NOT EXISTS campaign_hits (
  day TEXT NOT NULL, path TEXT NOT NULL, link_key TEXT NOT NULL DEFAULT '',
  utm_source TEXT NOT NULL DEFAULT '', utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '', utm_content TEXT NOT NULL DEFAULT '',
  edge_clicks INTEGER NOT NULL DEFAULT 0,
  preview_bots INTEGER NOT NULL DEFAULT 0,
  beacon_visits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content)
);
CREATE TABLE IF NOT EXISTS goal_ladders (name TEXT PRIMARY KEY, steps_json TEXT NOT NULL, created_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS change_markers (id TEXT PRIMARY KEY, note TEXT NOT NULL, path TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL);
CREATE INDEX IF NOT EXISTS change_markers_at ON change_markers (at DESC);
