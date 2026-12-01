import { describe, expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { findCssViolations, findRoundedContainers } from "./css-architecture";

const stylesDir = resolve(import.meta.dir, "../styles");

describe("findCssViolations", () => {
  test("accepts tokens, layered base/components, and reduced-motion media", () => {
    const css = [
      '@import "./tokens.css";',
      ":root { --washi: oklch(0.96 0.01 84); }",
      "@media (max-width: 960px) { :root { --meridian-x: 86%; } }",
      '@layer base { [data-surface="basalt"] { --surface-link: var(--basalt-link); } }',
      "@layer components { .surface-basalt { color: var(--surface-fg); } }",
      "@media (prefers-reduced-motion: reduce) { * { transition-duration: 0.01ms !important; } }",
    ].join("\n");
    expect(findCssViolations(css, "ok.css")).toEqual([]);
  });

  test("flags unlayered top-level and media rules", () => {
    const css = [
      "body { color: red; }",
      "@media (max-width: 960px) { .card { padding: 4px; } }",
    ].join("\n");
    const hits = findCssViolations(css, "bad.css");
    expect(hits.map((h) => [h.kind, h.line, h.selector])).toEqual([
      ["unlayered-rule", 1, "body"],
      ["unlayered-rule", 2, ".card"],
    ]);
  });

  test("flags data-surface descendant overrides even inside @layer", () => {
    const css = [
      "@layer components {",
      '  [data-surface="washi"] a:not([data-slot="button"]) { color: blue; }',
      '  [data-surface="basalt"] .status-live { color: green; }',
      "}",
    ].join("\n");
    const hits = findCssViolations(css, "override.css");
    expect(hits.map((h) => h.kind)).toEqual(["surface-descendant-override", "surface-descendant-override"]);
  });

  test("flags leftover ring-of-fire import", () => {
    const hits = findCssViolations('@import "./ring-of-fire.css";', "global.css");
    expect(hits.map((h) => h.kind)).toEqual(["duplicate-ring-of-fire"]);
  });

  test("all real stylesheets in site/src/styles pass cleanly", () => {
    const files = readdirSync(stylesDir).filter((f) => f.endsWith(".css"));
    expect(files.sort()).toEqual(["command-header.css", "global.css", "surfaces.css", "tokens.css"]);
    for (const f of files) {
      const css = readFileSync(resolve(stylesDir, f), "utf8");
      expect(findCssViolations(css, f)).toEqual([]);
    }
  });
});

describe("sharp corners", () => {
  test("flags rounded container classes, including variants, with line numbers", () => {
    const src = '<div className="border">\n<div className="rounded-xl md:rounded-lg">\n<S className="data-[x]:rounded-2xl" />';
    expect(findRoundedContainers(src, "a.tsx").map((v) => [v.line, v.selector])).toEqual([
      [2, "rounded-xl"],
      [2, "md:rounded-lg"],
      [3, "data-[x]:rounded-2xl"],
    ]);
  });

  test("lets status dots and square corners through", () => {
    expect(findRoundedContainers('<span className="size-1.5 rounded-full rounded-none rounded-sm" />', "a.tsx")).toEqual([]);
  });
});
