export type ImportSource = "umami" | "plausible";
export interface ImportRow { day: string; path: string; ref_tag: string; referrer_host: string; n: number; }
export type ImportParseResult =
  | { ok: true; format: "csv" | "json"; rows: ImportRow[]; batches: ImportRow[][]; skipped: number; warnings: string[] }
  | { ok: false; code: "import_empty" | "import_schema_error"; message: string; detectedColumns: string[]; hint: string };

const SU = "SCHEMA-UPDATE.md", HINT = `Need day|date|created_at, path|url_path|page|url, n|visitors|pageviews|views|count (${SU}).`;
const DK = ["day", "date", "created_at"], PK = ["path", "url_path", "page", "url"], NK = ["n", "visitors", "pageviews", "views", "count"];
const HK = ["referrer_host", "referrer_domain", "referrer_source", "referrer"], RK = ["ref_tag", "utm_source", "ref"];

export function normDay(raw: string): string | null { const d = raw.trim().slice(0, 10); return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : null; }
export function normPath(raw: string): string { const p = raw.trim().split(/[?#]/)[0] ?? ""; return (p[0] === "/" ? p : `/${p}`).slice(0, 200); }
export function normHost(raw: string): string {
  const l = raw.trim().toLowerCase(), h = (l.startsWith("https://") ? l.slice(8) : l.startsWith("http://") ? l.slice(7) : l).split("/")[0] ?? "";
  return (h.startsWith("www.") ? h.slice(4) : h).slice(0, 120);
}
export function chunkRows(rows: readonly ImportRow[], size = 500): ImportRow[][] {
  const step = Math.max(1, Math.floor(size)), out: ImportRow[][] = [];
  for (let i = 0; i < rows.length; i += step) out.push(rows.slice(i, i + step));
  return out;
}

type R = Record<string, unknown>;
const rec = (v: unknown): v is R => typeof v === "object" && v !== null && !Array.isArray(v);
const unq = (s: string) => s.trim().replace(/^"+|"+$/g, "");
const fail = (msg: string, detectedColumns: string[] = []): ImportParseResult => ({ ok: false, code: "import_schema_error", message: `${msg}; see ${SU}.`, detectedColumns, hint: HINT });
const done = (format: "csv" | "json", rows: ImportRow[], skipped: number): ImportParseResult =>
  ({ ok: true, format, rows, batches: chunkRows(rows, 500), skipped, warnings: skipped ? [`Skipped ${skipped} invalid row(s).`] : [] });
const str = (o: R, ks: readonly string[]) => { for (const k of ks) if (typeof o[k] === "string") return o[k]; return null; };
const pos = (o: R, ks: readonly string[]) => { for (const k of ks) { const v = o[k]; if (typeof v === "number" && Number.isInteger(v) && v > 0) return v; } return 0; };

function parseJson(t: string): ImportParseResult {
  let v: unknown;
  try { v = JSON.parse(t); } catch (e) { return fail(`Invalid JSON: ${e instanceof Error ? e.message : String(e)}`); }
  const arr = Array.isArray(v) ? v : rec(v) && Array.isArray(v.rows) ? v.rows : null;
  if (!arr) return fail('Expected JSON array or {"rows":[...]}', rec(v) ? Object.keys(v) : []);
  const rows: ImportRow[] = [];
  let skipped = 0, cols: string[] = [];
  for (const x of arr) {
    if (!rec(x)) { skipped++; continue; }
    if (!cols.length) cols = Object.keys(x);
    const dr = str(x, DK), day = dr !== null ? normDay(dr) : null, pr = str(x, PK.slice(0, 3)), n = pos(x, ["n", "pageviews", "visitors", "views"]);
    if (!day || pr === null || n <= 0) { skipped++; continue; }
    const hr = str(x, [HK[0], HK[1], HK[3]]);
    rows.push({ day, path: normPath(pr), ref_tag: (str(x, RK.slice(0, 2)) ?? "").slice(0, 64), referrer_host: hr !== null ? normHost(hr) : "", n });
  }
  return rows.length ? done("json", rows, skipped) : fail("No valid JSON rows", cols);
}

function parseCsv(source: ImportSource, t: string): ImportParseResult {
  const lines = t.split(/\r?\n/).filter((l) => l.trim()), cols = lines[0].split(",").map((c) => unq(c).toLowerCase());
  const idx = (ks: readonly string[]) => cols.findIndex((c) => ks.includes(c)), [di, pi, ni, hi, ri] = [idx(DK), idx(PK), idx(NK), idx(HK), idx(RK)];
  if (di < 0 || pi < 0 || ni < 0) return fail(`Unrecognized ${source} CSV (${cols.join(",")})`, cols);
  const rows: ImportRow[] = [];
  let skipped = 0;
  for (let i = 1; i < lines.length; i++) {
    const f = lines[i].split(",").map(unq), day = f[di] !== undefined ? normDay(f[di]) : null, p = f[pi], n = f[ni] && /^\d+$/.test(f[ni]) ? Number(f[ni]) : 0;
    if (!day || p === undefined || n <= 0) { skipped++; continue; }
    rows.push({ day, path: normPath(p), ref_tag: ri >= 0 && f[ri] ? f[ri].slice(0, 64) : "", referrer_host: hi >= 0 && f[hi] ? normHost(f[hi]) : "", n });
  }
  return rows.length ? done("csv", rows, skipped) : fail("CSV parsed 0 positive rows", cols);
}

export function parseImportExport(source: ImportSource, raw: string): ImportParseResult {
  const t = raw.trim();
  if (!t) return { ok: false, code: "import_empty", message: `Empty export. See ${SU}.`, detectedColumns: [], hint: `Paste Umami JSON or Plausible CSV; see ${SU}.` };
  return t[0] === "[" || t[0] === "{" ? parseJson(t) : parseCsv(source, t);
}
