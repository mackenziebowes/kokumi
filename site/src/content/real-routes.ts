import { existsSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { realRoutePaths, type PageSurface } from "../domain/page-file";

// Astro bundles this file under dist/, so the pages directory is found from the site root.
function pagesDirectory(): string {
  let dir = dirname(fileURLToPath(import.meta.url));
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(dir, "astro.config.mjs")) && existsSync(join(dir, "src", "pages"))) {
      return join(dir, "src", "pages");
    }
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  throw new Error("Could not find site/src/pages");
}

const pagesDir = pagesDirectory();

function filesUnder(dir: string, prefix: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    const rel = prefix ? `${prefix}/${name}` : name;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) filesUnder(abs, rel, out);
    else out.push(rel.split("\\").join("/"));
  }
}

export function pageFiles(): string[] {
  const out: string[] = [];
  filesUnder(pagesDir, "", out);
  return out;
}

// Routes that already have a page file. Catch-alls read this and skip them.
export function realRoutes(surface: PageSurface): Set<string> {
  return realRoutePaths(pageFiles(), surface);
}
