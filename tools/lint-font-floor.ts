import { readdirSync, readFileSync, statSync } from "node:fs";
import { extname, join, relative, resolve } from "node:path";
import { findSubFloorFonts, type FontViolation } from "../site/src/domain/font-floor";

const EXTS = new Set([".ts", ".tsx", ".astro", ".css"]);

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === "dist" || name.startsWith(".")) continue;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      walk(full, out);
    } else if (EXTS.has(extname(name)) && !name.endsWith(".test.ts")) {
      out.push(full);
    }
  }
  return out;
}

export function scanFontFloor(repoRoot: string, dirs = ["site/src", "dashboard/src"]): FontViolation[] {
  const violations: FontViolation[] = [];
  for (const d of dirs) {
    const abs = resolve(repoRoot, d);
    for (const file of walk(abs)) {
      const rel = relative(repoRoot, file);
      const src = readFileSync(file, "utf8");
      violations.push(...findSubFloorFonts(src, rel));
    }
  }
  return violations;
}

if (import.meta.main) {
  const root = resolve(import.meta.dir, "..");
  const hits = scanFontFloor(root);
  if (hits.length) {
    for (const v of hits) {
      console.error(`${v.file}:${v.line} - ${v.match} (${Number(v.px.toFixed(2))}px < 12px)`);
    }
    process.exit(1);
  }
  console.log("font-floor: 0 violations");
}
