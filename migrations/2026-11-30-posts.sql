-- A post the page script declares on the beacon. Not a view: the row stays when the view count is zero.
-- Run once per database: wrangler d1 execute <database> --remote --file migrations/2026-11-30-posts.sql
-- A second run changes nothing (CREATE TABLE IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS posts (
  path TEXT PRIMARY KEY,
  title TEXT,
  published_at TEXT,
  label TEXT CHECK (label IS NULL OR label IN ('post', 'product', 'offer'))
);
