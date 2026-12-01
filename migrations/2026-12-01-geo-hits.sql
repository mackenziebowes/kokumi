-- Unlinked daily geo aggregates (country, region, city), completely severed from views and visitor keys.
CREATE TABLE IF NOT EXISTS geo_hits (
  day TEXT NOT NULL,
  country TEXT NOT NULL,
  region TEXT NOT NULL,
  city TEXT NOT NULL,
  n INTEGER NOT NULL,
  PRIMARY KEY (day, country, region, city)
);
