import { expect, test } from "bun:test";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "..");
const skip = new Set(["ui"]);

function files(dir: string, out: string[]) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name) && dir.endsWith("/components")) continue;
    const abs = join(dir, name);
    if (statSync(abs).isDirectory()) files(abs, out);
    else if (/\.(ts|tsx|astro|css|md)$/.test(name)) out.push(abs);
  }
}

test("site copy has no em dash", () => {
  const found: string[] = [];
  const list: string[] = [];
  files(root, list);
  for (const file of list) {
    const text = readFileSync(file, "utf8");
    const em = String.fromCharCode(8212);
    const named = "&" + "mdash;";
    const numeric = "&#" + "8212;";
    if (text.includes(em) || text.includes(named) || text.includes(numeric)) found.push(file);
  }
  expect(found).toEqual([]);
});
