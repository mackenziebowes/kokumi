// Allowlist of product source agents read, and tests agents write.
// Each file must stay under 5,000 characters. This is not one glob.
// Not counted: copied shadcn UI, ranges, fixtures, lockfiles, generated output, READMEs.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const LIMIT = 5000;
const root = join(import.meta.dir, "..");
const skipDir = new Set(["node_modules", "target", "dist", "build", ".git", ".wrangler"]);
const lockfile = new Set([
  "Cargo.lock",
  "package-lock.json",
  "bun.lock",
  "bun.lockb",
  "yarn.lock",
  "pnpm-lock.yaml",
]);

function walk(dir: string, take: (rel: string) => boolean, out: Set<string>) {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    if (skipDir.has(name)) continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) walk(abs, take, out);
    else {
      const rel = relative(root, abs).split("\\").join("/");
      if (take(rel)) out.add(rel);
    }
  }
}

function excluded(rel: string): boolean {
  if (rel.startsWith("dashboard/src/components/ui/")) return true;
  if (rel.startsWith("site/src/components/ui/")) return true;
  if (rel.startsWith("ranges/")) return true;
  if (rel.startsWith("dashboard/fixtures/")) return true;
  const base = rel.slice(rel.lastIndexOf("/") + 1);
  if (base.toLowerCase().startsWith("readme")) return true;
  if (lockfile.has(base)) return true;
  return false;
}

const files = new Set<string>();
const ts = (rel: string) => rel.endsWith(".ts") || rel.endsWith(".tsx");
walk(join(root, "src"), (rel) => rel.endsWith(".rs"), files);
walk(join(root, "cli/src"), (rel) => rel.endsWith(".rs"), files);
walk(join(root, "cli/tests"), (rel) => rel.endsWith(".rs"), files);
walk(join(root, "dashboard/src"), (rel) => ts(rel) && !rel.startsWith("dashboard/src/components/ui/"), files);
walk(join(root, "dashboard/server"), (rel) => rel.endsWith(".ts"), files);
walk(join(root, "tools"), (rel) => rel.endsWith(".ts"), files);
walk(join(root, "site/src"), (rel) => {
  if (rel.includes("/components/ui/")) return false;
  return rel.endsWith(".ts") || rel.endsWith(".tsx") || rel.endsWith(".astro");
}, files);
walk(join(root, "migrations"), (rel) => rel.endsWith(".sql"), files);
if (existsSync(join(root, "schema.sql"))) files.add("schema.sql");
walk(root, (rel) => rel.endsWith(".test.ts") || rel.endsWith(".test.tsx") || rel.endsWith("_test.rs"), files);

const counted = [...files].filter((rel) => !excluded(rel)).sort();
const over: string[] = [];
for (const rel of counted) {
  const chars = Array.from(readFileSync(join(root, rel), "utf8")).length;
  const mark = chars > LIMIT ? " OVER" : "";
  if (chars > LIMIT) over.push(rel);
  console.log(`${String(chars).padStart(5)}  ${rel}${mark}`);
}
console.log(`${counted.length} files, ${over.length} over ${LIMIT} characters`);
if (over.length) process.exit(1);
