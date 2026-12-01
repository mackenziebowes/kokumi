import type { DocTable } from "../domain/doc-page";

export const apiReadRoutesTable: DocTable = {
  headers: ["Method & Route", "Query params", "Returns"],
  rows: [
    ["GET /api/v1/counts", "days (default 7)", "from, edge[], beacon[], beacon_by_day[]"],
    ["GET /api/v1/hits", "days, limit (max 500)", "Raw aggregated hits rows"],
    ["GET /api/v1/internal", "days (default 7)", "from, truncated (50k cap), internal[]"],
    ["GET /api/v1/views", "days or day=YYYY-MM-DD", "from, truncated (5k cap), views[]"],
    ["GET /api/v1/links", "day=YYYY-MM-DD", "Component link clicks per view"],
    ["GET /api/v1/components", "day=YYYY-MM-DD", "Component interactions per view"],
    ["GET /api/v1/tools", "days, tool", "Edge-proxied tool outcomes"],
    ["GET /api/v1/geo", "days (default 7)", "Unlinked daily geo_hits (country, region, city, n)"],
    ["GET /api/v1/goals", "none", "Up to 200 configured goals"],
    ["GET /api/v1/posts", "path, label", "posts[] metadata and truncated (500 cap)"],
    ["GET /api/v1/privacy", "none", "config.raw_ip_opt_in and live privacy rows"],
    ["GET /api/v1/health", "none", "Classifier canary report and CF free-plan limits snapshot"],
  ],
};

export const apiWriteRoutesTable: DocTable = {
  headers: ["Method & Route", "Body contract", "Behavior"],
  rows: [
    ["POST /api/v1/goals", "{ name, kind, target }", "Upserts conversion goal in D1 goals table"],
    ["POST /api/v1/import", "{ source: umami|plausible, rows[<=500] }", "Upserts daily aggregates into visits"],
  ],
};
