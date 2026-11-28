-- meduri-pentri: each view's device class, for a views table made before 2026-11-28 (schema.sql has it for new ones).
-- Run once per database: wrangler d1 execute <database> --remote --file migrations/2026-11-28-views-device.sql
-- A second run fails with "duplicate column name: device" and changes nothing.
ALTER TABLE views ADD COLUMN device TEXT CHECK (device IS NULL OR device IN ('phone', 'desktop'));
