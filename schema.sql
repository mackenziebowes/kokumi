-- Edge hits: one row per day, path and who asked. No IP, no user-agent text, no cookie, no id.
CREATE TABLE IF NOT EXISTS hits (
  day TEXT NOT NULL, path TEXT NOT NULL, kind TEXT NOT NULL,
  ref TEXT NOT NULL, referrer_host TEXT NOT NULL,
  audience TEXT NOT NULL, operator TEXT NOT NULL, product TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, path, kind, ref, referrer_host, audience, operator, product)
);
-- Internal clicks (#4286): a counted page request whose Referer is a page of this same site. One row per day, page and
-- the page it came from (a path on our own site: no query, no fragment, no host). Nothing about the person.
CREATE TABLE IF NOT EXISTS internal_hits (
  day TEXT NOT NULL, path TEXT NOT NULL, from_path TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, path, from_path)
);
-- Pane's table (JS beacon), kept as it is so the existing rows stay readable.
CREATE TABLE IF NOT EXISTS visits (
  day TEXT NOT NULL, path TEXT NOT NULL, ref TEXT NOT NULL, referrer_host TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, path, ref, referrer_host)
);
-- Slice 2 (design #1508 rev 6): one row per page view whose script ran. ip, visitor and place stay NULL for
-- EU, EEA and UK visitors. visitor = first 12 bytes of sha256(VISITOR_SALT, ip, user agent), hex.
CREATE TABLE IF NOT EXISTS views (
  view TEXT PRIMARY KEY, day TEXT NOT NULL, at INTEGER NOT NULL, path TEXT NOT NULL,
  ref TEXT NOT NULL, referrer_host TEXT NOT NULL, screen TEXT NOT NULL, language TEXT NOT NULL,
  ip TEXT, visitor TEXT, country TEXT NOT NULL, region TEXT, city TEXT, asn INTEGER, network TEXT,
  visible_ms INTEGER NOT NULL DEFAULT 0, deepest_scroll INTEGER NOT NULL DEFAULT 0,
  -- phone or desktop as the page saw it (matchMedia '(hover:hover) and (pointer:fine)'); NULL from a script that sends none.
  -- A database made before 2026-11-28 gets this column from migrations/2026-11-28-views-device.sql.
  device TEXT CHECK (device IS NULL OR device IN ('phone', 'desktop'))
);
CREATE INDEX IF NOT EXISTS views_day ON views (day);
CREATE INDEX IF NOT EXISTS views_visitor ON views (visitor);
-- Every component a view showed, and what was done with it (seen, clicked, opened, closed, played, copied, submitted).
CREATE TABLE IF NOT EXISTS component_events (
  view TEXT NOT NULL, day TEXT NOT NULL, path TEXT NOT NULL, component TEXT NOT NULL, area TEXT NOT NULL, section TEXT NOT NULL,
  kind TEXT NOT NULL, n INTEGER NOT NULL, ms INTEGER NOT NULL,
  PRIMARY KEY (view, component, area, section, kind)
);
CREATE INDEX IF NOT EXISTS component_events_day ON component_events (day, path);

-- Tools (#2117): one row per call to a tool Worker behind Kokumi, written at the edge from what the tool reports in
-- x-tool-outcome. input is the public website name the visitor typed (disclosed on /privacy); bad input is stored as ''.
-- visitor is the same key as views.visitor, NULL for EU, EEA and UK visitors; no IP is stored here.
CREATE TABLE IF NOT EXISTS tool_events (
  day TEXT NOT NULL, at INTEGER NOT NULL, tool TEXT NOT NULL, input TEXT NOT NULL,
  outcome TEXT NOT NULL, verdict TEXT NOT NULL, turnstile TEXT NOT NULL,
  audience TEXT NOT NULL, operator TEXT NOT NULL, product TEXT NOT NULL,
  visitor TEXT, country TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tool_events_day ON tool_events (day, tool);

-- A post the page script declares on the beacon (label, published_at, title). Not a view, not derived from the path.
-- A database made before this gets the table from migrations/2026-11-30-posts.sql.
CREATE TABLE IF NOT EXISTS posts (
  path TEXT PRIMARY KEY,
  title TEXT,
  published_at TEXT,
  label TEXT CHECK (label IS NULL OR label IN ('post', 'product', 'offer'))
);
