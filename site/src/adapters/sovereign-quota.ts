import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { SovereignQuota } from "../domain/sovereign-limits";

interface RawCfLimits {
  verified_at: string;
  workers_requests_per_day: number;
  d1_rows_read_per_day: number;
  d1_rows_written_per_day: number;
  d1_storage_bytes: number;
}

function repoRoot(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(dir, "limits", "cloudflare-free.json"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("Could not find limits/cloudflare-free.json");
}

export function loadSovereignQuota(): SovereignQuota {
  const raw = JSON.parse(readFileSync(join(repoRoot(), "limits", "cloudflare-free.json"), "utf8")) as RawCfLimits;
  return {
    verifiedAt: raw.verified_at,
    reqLimit: raw.workers_requests_per_day,
    readLimit: raw.d1_rows_read_per_day,
    writeLimit: raw.d1_rows_written_per_day,
    storageMb: Math.round(raw.d1_storage_bytes / (1024 * 1024)),
  };
}
