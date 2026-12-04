import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  findEagerDesktopIslandImports,
  findMobileBackdropBlurViolations,
  findRuntimeSvgFilterViolations,
} from "./mobile-perf";

const srcDir = resolve(import.meta.dir, "..");
const read = (rel: string) => readFileSync(resolve(srcDir, rel), "utf8");

describe("findRuntimeSvgFilterViolations", () => {
  test("flags <feTurbulence and filter: url(#...) with line numbers", () => {
    const src = '<svg>\n  <filter id="s"><feTurbulence type="fractalNoise" /></filter>\n</svg>\n.g { filter: url(#stone-grain); }';
    expect(findRuntimeSvgFilterViolations(src, "Base.astro")).toEqual([
      { kind: "runtime-svg-filter", file: "Base.astro", line: 2, detail: "<feTurbulence" },
      { kind: "runtime-svg-filter", file: "Base.astro", line: 4, detail: "filter: url(#stone-grain)" },
    ]);
  });

  test("allows clean CSS and comments", () => {
    const src = "/* filter: url(#s); */\n<!-- <feTurbulence /> -->\n.g { background-image: radial-gradient(#000 1px, transparent 1px); }";
    expect(findRuntimeSvgFilterViolations(src, "surfaces.css")).toEqual([]);
  });
});

describe("findMobileBackdropBlurViolations", () => {
  test("flags backdrop-blur-* on mobile/card components", () => {
    const src = '<div className="bg-washi/95 md:backdrop-blur-md backdrop-blur-sm" />';
    expect(findMobileBackdropBlurViolations(src, "site/src/components/doc-minimap-mobile.tsx").map((v) => v.detail)).toEqual([
      "md:backdrop-blur-md",
      "backdrop-blur-sm",
    ]);
    expect(findMobileBackdropBlurViolations(src, "privacy-gate-diagram.tsx")).toHaveLength(2);
    expect(findMobileBackdropBlurViolations(src, "hero-lens-toggle.tsx")).toHaveLength(2);
    expect(findMobileBackdropBlurViolations(src, "other-card.tsx")).toEqual([]);
  });

  test("requires desktop-only media gating for backdrop-filter blur in command-header.css", () => {
    const bad = '@layer components {\n  header[data-surface="washi"] { backdrop-filter: blur(12px); }\n}';
    expect(findMobileBackdropBlurViolations(bad, "command-header.css")).toEqual([
      { kind: "mobile-backdrop-blur", file: "command-header.css", line: 2, detail: "backdrop-filter: blur(12px)" },
    ]);
    const ok = [
      "@layer components {",
      "  @media (min-width: 961px) and (hover: hover) and (pointer: fine) {",
      '    header[data-surface="washi"] { backdrop-filter: blur(12px); }',
      "  }",
      "}",
    ].join("\n");
    expect(findMobileBackdropBlurViolations(ok, "command-header.css")).toEqual([]);
  });
});

describe("findEagerDesktopIslandImports", () => {
  test("flags static imports of desktop islands in host components", () => {
    const src = 'import { useEffect } from "react";\nimport { MurmurationCanvas } from "./murmuration-canvas";\nimport { WashiPlateSurface } from "./washi-plate-surface";';
    expect(findEagerDesktopIslandImports(src, "basalt-hero.tsx").map((v) => [v.line, v.kind])).toEqual([
      [2, "eager-desktop-island-import"],
      [3, "eager-desktop-island-import"],
    ]);
    expect(findEagerDesktopIslandImports(src, "washi-dual-lens.tsx")).toHaveLength(2);
    expect(findEagerDesktopIslandImports(src, "washi-signal-horizon.tsx")).toHaveLength(2);
  });

  test("allows dynamic import() and type-only imports", () => {
    const src = 'import type { Props } from "./washi-plate-surface";\nconst a = () => import("./murmuration-canvas");\nconst b = () => import("./washi-plate-surface");';
    expect(findEagerDesktopIslandImports(src, "washi-dual-lens.tsx")).toEqual([]);
  });
});

describe("repo-wide mobile perf", () => {
  const files = [
    "styles/surfaces.css",
    "styles/command-header.css",
    "layouts/Base.astro",
    "layouts/DocsLayout.astro",
    "components/basalt-hero.tsx",
    "components/washi-dual-lens.tsx",
    "components/washi-signal-horizon.tsx",
    "components/doc-minimap-mobile.tsx",
    "components/privacy-gate-diagram.tsx",
    "components/hero-lens-toggle.tsx",
    "components/mobile-nav.tsx",
  ];

  test("real styles, layouts, and components pass all guards", () => {
    const violations = files.flatMap((file) => {
      const src = read(file);
      return [
        ...findRuntimeSvgFilterViolations(src, file),
        ...findMobileBackdropBlurViolations(src, file),
        ...findEagerDesktopIslandImports(src, file),
      ];
    });
    expect(violations).toEqual([]);
    expect(read("components/mobile-nav.tsx")).not.toMatch(/backdrop-blur-/);
  });

  test("DocsLayout uses client:media on DocMinimap", () => {
    const tags = read("layouts/DocsLayout.astro").match(/<DocMinimap\b[^>]*>/g) ?? [];
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) {
      expect(tag).toContain("client:media=");
      expect(tag).not.toContain("client:load");
    }
  });
});
