import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  compositeOver,
  contrastRatio,
  extractCssVars,
  oklchToLinearRgb,
  parseOklch,
  relativeLuminance,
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
  const ring = read("site/src/styles/ring-of-fire.css");
  const globalCss = read("site/src/styles/global.css");
  const siteVars = { ...extractCssVars(globalCss), ...extractCssVars(ring) };

  it("checks site Washi ink and surface pairs", () => {
    checkPairs(
      "site/washi",
      siteVars,
      ["--sumi", "--sumi-muted", "--band-human-ink", "--band-verified-ink", "--band-claimed-ink", "--band-moved"],
      ["--washi", "--washi-card"],
    );
    checkPairs("site/theme", siteVars, ["--foreground", "--muted-foreground"], ["--background", "--card", "--popover", "--muted"]);
  });

  it("checks site status badges", () => {
    const re = /\.(status-(?:live|partial|building|planned|deciding))\s*\{\s*color:\s*(oklch\([^;]+\));[^}]*background:\s*(oklch\([^;]+\));/g;
    const matches = [...globalCss.matchAll(re)];
    expect(matches.length).toBe(5);
    for (const m of matches) expectAa(`site .${m[1]}`, m[2], m[3]);
  });

  it("checks site Basalt ink and badge pairs", () => {
    checkPairs(
      "site/basalt",
      siteVars,
      ["--basalt-ink", "--basalt-muted", "--band-verified", "--band-claimed", "--band-human"],
      ["--basalt", "--basalt-elevated"],
    );
    const link = ring.match(/\[data-surface="basalt"\] a:not\(\[data-slot="button"\]\)\s*\{\s*color:\s*(oklch\([^;]+\));/);
    expect(link).not.toBeNull();
    expectAa("site/basalt link on --basalt", link![1], siteVars["--basalt"]);
    expectAa("site/basalt link on --basalt-elevated", link![1], siteVars["--basalt-elevated"]);

    const badge = ring.match(/\[data-surface="basalt"\] \.status-live\s*\{[^}]*background:\s*(oklch\([^;]+\));/);
    expect(badge).not.toBeNull();
    const ov = parseOklch(badge![1]);
    const base = parseOklch(siteVars["--basalt"]);
    const chipBg = compositeOver(oklchToLinearRgb(ov.l, ov.c, ov.h), oklchToLinearRgb(base.l, base.c, base.h), ov.alpha);
    const fg = parseOklch(siteVars["--band-verified"]);
    const lFg = relativeLuminance(oklchToLinearRgb(fg.l, fg.c, fg.h));
    const lBg = relativeLuminance(chipBg);
    const ratio = (Math.max(lFg, lBg) + 0.05) / (Math.min(lFg, lBg) + 0.05);
    expect(ratio, `site/basalt .status-live = ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(4.5);
  });

  it("checks dashboard Washi and Basalt tokens", () => {
    const dashVars = extractCssVars(read("dashboard/src/index.css"));
    checkPairs(
      "dashboard/washi",
      dashVars,
      ["--foreground", "--muted-foreground", "--band-verified-ink", "--band-claimed-ink", "--band-human-ink", "--band-moved"],
      ["--background", "--card", "--muted"],
    );
    checkPairs("dashboard/basalt", dashVars, ["--basalt-ink", "--basalt-muted", "--band-verified", "--band-claimed", "--band-human"], ["--basalt"]);
  });

  it("isolates light overlays inside basalt headers and orders washi rules last", () => {
    expect(read("site/src/components/mega-menu.tsx")).toContain('data-surface="washi"');
    expect(read("site/src/components/mobile-nav.tsx")).toContain('data-surface="washi"');

    const bLink = ring.indexOf('[data-surface="basalt"] a:not([data-slot="button"])');
    const wLink = ring.indexOf('[data-surface="washi"] a:not([data-slot="button"])');
    expect(bLink).toBeGreaterThan(-1);
    expect(wLink).toBeGreaterThan(bLink);

    const bBadge = ring.indexOf('[data-surface="basalt"] .status-live');
    const wBadge = ring.indexOf('[data-surface="washi"] .status-live');
    expect(bBadge).toBeGreaterThan(-1);
    expect(wBadge).toBeGreaterThan(bBadge);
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
