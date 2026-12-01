import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { findCssViolations, type CssViolation } from "../site/src/domain/css-architecture";

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (extname(name) === ".css") out.push(full);
  }
  return out;
}

export function scanCssArchitecture(repoRoot: string, dirs = ["site/src/styles"]): CssViolation[] {
  const violations: CssViolation[] = [];
  for (const d of dirs) {
    for (const file of walk(resolve(repoRoot, d))) {
      const rel = relative(repoRoot, file);
      violations.push(...findCssViolations(readFileSync(file, "utf8"), rel));
    }
  }
  return violations;
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const hits = scanCssArchitecture(root);
  if (hits.length) {
    for (const v of hits) {
      console.error(`${v.file}:${v.line} [${v.kind}] ${v.selector}`);
    }
    process.exit(1);
  }
  console.log("css-architecture: 0 violations");
}
