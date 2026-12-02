import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { findCssViolations, findRoundedContainers, type CssViolation } from "../site/src/domain/css-architecture";

function walk(dir: string, exts: string[], skip: string[] = [], out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (skip.some((s) => full.endsWith(s))) continue;
    if (statSync(full).isDirectory()) walk(full, exts, skip, out);
    else if (exts.includes(extname(name))) out.push(full);
  }
  return out;
}

export function scanCssArchitecture(repoRoot: string, dirs = ["site/src/styles", "dashboard/src"]): CssViolation[] {
  const violations: CssViolation[] = [];
  for (const d of dirs) {
    for (const file of walk(resolve(repoRoot, d), [".css"])) {
      const rel = relative(repoRoot, file);
      violations.push(...findCssViolations(readFileSync(file, "utf8"), rel));
    }
  }
  return violations;
}

// Generated shadcn primitives in components/ui read --radius, which the dashboard sets to 0px.
export function scanRoundedContainers(repoRoot: string, dirs = ["dashboard/src", "site/src"]): CssViolation[] {
  const violations: CssViolation[] = [];
  for (const d of dirs) {
    for (const file of walk(resolve(repoRoot, d), [".tsx", ".astro"], ["components/ui"])) {
      violations.push(...findRoundedContainers(readFileSync(file, "utf8"), relative(repoRoot, file)));
    }
  }
  return violations;
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const hits = [...scanCssArchitecture(root), ...scanRoundedContainers(root)];
  if (hits.length) {
    for (const v of hits) {
      console.error(`${v.file}:${v.line} [${v.kind}] ${v.selector}`);
    }
    process.exit(1);
  }
  console.log("css-architecture: 0 violations");
}
