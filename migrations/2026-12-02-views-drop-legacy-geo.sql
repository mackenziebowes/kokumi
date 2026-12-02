-- Drop dead nullable columns from views (geo aggregates live in unlinked geo_hits; ASN was never stored).
-- Run once per existing database: wrangler d1 execute <database> --remote --file migrations/2026-12-02-views-drop-legacy-geo.sql
ALTER TABLE views DROP COLUMN region;
ALTER TABLE views DROP COLUMN city;
ALTER TABLE views DROP COLUMN asn;
ALTER TABLE views DROP COLUMN network;
