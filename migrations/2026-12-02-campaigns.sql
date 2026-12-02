-- Campaign short links (/go/<channel>/<slug>) and bounded 5-field UTM rollups.
CREATE TABLE IF NOT EXISTS campaign_links (
  channel TEXT NOT NULL,
  slug TEXT NOT NULL,
  target_path TEXT NOT NULL,
  utm_source TEXT NOT NULL DEFAULT '',
  utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  utm_content TEXT NOT NULL DEFAULT '',
  utm_term TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (channel, slug)
);

CREATE TABLE IF NOT EXISTS campaign_hits (
  day TEXT NOT NULL,
  path TEXT NOT NULL,
  link_key TEXT NOT NULL DEFAULT '',
  utm_source TEXT NOT NULL DEFAULT '',
  utm_medium TEXT NOT NULL DEFAULT '',
  utm_campaign TEXT NOT NULL DEFAULT '',
  utm_content TEXT NOT NULL DEFAULT '',
  edge_clicks INTEGER NOT NULL DEFAULT 0,
  preview_bots INTEGER NOT NULL DEFAULT 0,
  beacon_visits INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content)
);
