// Validate limits/cloudflare-free.json schema, official sources, and verification age.
import { readFileSync } from "node:fs";
import { join } from "node:path";

type FreePlanLimits = {
  verified_at: string;
  sources: string[];
  workers_requests_per_day: number;
  d1_rows_read_per_day: number;
  d1_rows_written_per_day: number;
  d1_storage_bytes: number;
};

const path = join(import.meta.dir, "..", "limits", "cloudflare-free.json");
const raw = JSON.parse(readFileSync(path, "utf8")) as FreePlanLimits;

const numericFields: (keyof FreePlanLimits)[] = [
  "workers_requests_per_day",
  "d1_rows_read_per_day",
  "d1_rows_written_per_day",
  "d1_storage_bytes",
];
for (const key of numericFields) {
  const val = raw[key];
  if (typeof val !== "number" || !Number.isFinite(val) || val <= 0) {
    throw new Error(`Invalid positive limit for ${key}: ${String(val)}`);
  }
}

if (!Array.isArray(raw.sources) || !raw.sources.every((s) => s.startsWith("https://developers.cloudflare.com/"))) {
  throw new Error("All limit sources must point to https://developers.cloudflare.com/");
}

const verifiedMs = Date.parse(`${raw.verified_at}T00:00:00Z`);
if (Number.isNaN(verifiedMs)) {
  throw new Error(`Invalid verified_at date: ${raw.verified_at}`);
}

const ageDays = Math.floor((Date.now() - verifiedMs) / 86_400_000);
console.log(`Cloudflare free limits OK (verified ${raw.verified_at}, ${ageDays}d ago).`);
if (ageDays > 90) {
  console.warn("WARNING: limits/cloudflare-free.json is over 90 days old; re-verify against Cloudflare docs.");
}
