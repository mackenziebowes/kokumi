import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  compositeOver,
  contrastRatio,
  extractCssVars,
  extractSurfaceVars,
  oklchToLinearRgb,
  parseOklch,
  relativeLuminance,
  resolveCssVars,
} from "./contrast";

const repo = resolve(import.meta.dir, "../../..");
const read = (rel: string) => readFileSync(resolve(repo, rel), "utf8");

function expectAa(label: string, fg: string, bg: string, min = 4.5) {
  const ratio = contrastRatio(fg, bg);
  expect(ratio, `${label} (${fg} on ${bg}) = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
}

function checkPairs(scope: string, vars: Record<string, string>, fgs: string[], bgs: string[]) {
  for (const bgKey of bgs) {
    const bg = vars[bgKey];
    expect(bg, `${scope} missing ${bgKey}`).toBeDefined();
    for (const fgKey of fgs) {
      const fg = vars[fgKey];
      expect(fg, `${scope} missing ${fgKey}`).toBeDefined();
      expectAa(`${scope} ${fgKey} on ${bgKey}`, fg, bg);
    }
  }
}

describe("WCAG AA contrast & surface isolation", () => {
  const tokens = read("site/src/styles/tokens.css");
  const surfaces = read("site/src/styles/surfaces.css");
  const globalCss = read("site/src/styles/global.css");
  const siteVars = resolveCssVars({ ...extractCssVars(globalCss), ...extractCssVars(tokens) });
  const washiVars = resolveCssVars({ ...siteVars, ...extractSurfaceVars(tokens, "washi") });
  const basaltVars = resolveCssVars({ ...siteVars, ...extractSurfaceVars(tokens, "basalt") });

  it("checks site Washi ink and surface pairs", () => {
    checkPairs(
      "site/washi",
      washiVars,
      ["--sumi", "--sumi-muted", "--band-human-ink", "--band-verified-ink", "--band-claimed-ink", "--band-moved", "--surface-link"],
      ["--washi", "--washi-card"],
    );
    checkPairs("site/theme", siteVars, ["--foreground", "--muted-foreground"], ["--background", "--card", "--popover", "--muted"]);
  });

  it("checks site status badges on both surfaces", () => {
    const re = /\.(status-(?:partial|building|planned|deciding))\s*\{\s*color:\s*(oklch\([^;]+\));[^}]*background:\s*(oklch\([^;]+\));/g;
    const matches = [...surfaces.matchAll(re)];
    expect(matches.length).toBe(4);
    for (const m of matches) expectAa(`site .${m[1]}`, m[2], m[3]);

    expectAa("site/washi .status-live", washiVars["--status-live-fg"], washiVars["--status-live-bg"]);

    const ov = parseOklch(basaltVars["--status-live-bg"]);
    const base = parseOklch(basaltVars["--basalt"]);
    const chipBg = compositeOver(oklchToLinearRgb(ov.l, ov.c, ov.h), oklchToLinearRgb(base.l, base.c, base.h), ov.alpha);
    const fg = parseOklch(basaltVars["--status-live-fg"]);
    const lFg = relativeLuminance(oklchToLinearRgb(fg.l, fg.c, fg.h));
    const lBg = relativeLuminance(chipBg);
    const ratio = (Math.max(lFg, lBg) + 0.05) / (Math.min(lFg, lBg) + 0.05);
    expect(ratio, `site/basalt .status-live = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it("checks site Basalt ink and link pairs", () => {
    checkPairs(
      "site/basalt",
      basaltVars,
      ["--basalt-ink", "--basalt-muted", "--band-verified", "--band-claimed", "--band-human", "--surface-link"],
      ["--basalt", "--basalt-elevated"],
    );
  });

  it("checks dashboard Washi and Basalt tokens", () => {
    const dashVars = extractCssVars(read("dashboard/src/index.css"));
    checkPairs(
      "dashboard/washi",
      dashVars,
      ["--foreground", "--muted-foreground", "--band-verified-ink", "--band-claimed-ink", "--band-human-ink", "--band-moved"],
      ["--background", "--card", "--muted"],
    );
    checkPairs("dashboard/basalt", dashVars, ["--basalt-ink", "--basalt-muted", "--band-verified", "--band-claimed", "--band-human"], ["--basalt", "--basalt-elevated", "--basalt-deep"]);
    checkPairs("dashboard/alert-label", dashVars, ["--vermilion-ink"], ["--vermilion"]);
    checkPairs("dashboard/warn-label", dashVars, ["--basalt"], ["--band-claimed"]);
  });

  it("uses semantic CSS vars for surfaces without descendant overrides", () => {
    expect(read("site/src/components/mega-menu.tsx")).toContain('data-surface="washi"');
    expect(read("site/src/components/mobile-nav.tsx")).toContain('data-surface="washi"');
    for (const s of [washiVars, basaltVars]) {
      expect(s["--surface-link"]).toBeDefined();
      expect(s["--status-live-fg"]).toBeDefined();
      expect(s["--status-live-bg"]).toBeDefined();
    }
    const combined = `${tokens}\n${surfaces}\n${globalCss}`;
    expect(combined).not.toMatch(/\[data-surface=["'](?:washi|basalt)["']\]\s+(?:a\b|\.status-)/);
  });

  it("enforces >=12px text and full-ink anchors in docs UI", () => {
    const files = ["doc-code", "doc-minimap", "doc-minimap-views", "doc-minimap-mobile", "doc-page", "quickstart-page", "doc-twin-bar"];
    for (const f of files) {
      const src = read(`site/src/components/${f}.tsx`);
      expect(src).not.toMatch(/text-\[(?:9|10|11)px\]/);
      expect(src).not.toContain("opacity-55");
    }
  });
});
