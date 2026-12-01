import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import { scanFontFloor } from "../../../tools/lint-font-floor";
import { findSubFloorFonts } from "./font-floor";

describe("12px typography floor lint", () => {
  test("detects sub-12px Tailwind, CSS, SVG, and Canvas fonts", () => {
    const sample = [
      'const a = "text-[10px] text-[var(--sumi)]";',
      'const b = "text-[0.65rem] text-[clamp(10px,2vw,16px)]";',
      '.x { font-size: 11px; }',
      '<text fontSize="9.5" font-size="10">D1</text>',
      '<span style={{ fontSize: "11px" }}>hi</span>',
      'ctx.font = "500 11px monospace";',
    ].join("\n");

    const hits = findSubFloorFonts(sample, "sample.tsx");
    expect(hits.map((h) => Number(h.px.toFixed(1)))).toEqual([10, 10.4, 10, 11, 9.5, 10, 11, 11]);
  });

  test("permits >=12px sizes, non-size arbitrary classes, and explicit escapes", () => {
    const clean = [
      'const ok = "text-xs text-[12px] text-[0.75rem] text-[oklch(0.4_0.01_258)]";',
      '.y { font-size: 0.75rem; }',
      '<text fontSize="12">D1</text>',
      'ctx.font = "500 12px monospace";',
      'const exc = "text-[10px]"; // allow-micro-text: test fixture',
    ].join("\n");

    expect(findSubFloorFonts(clean, "clean.tsx")).toEqual([]);
  });

  test("enforces zero <12px font sizes across site/src and dashboard/src", () => {
    const root = resolve(import.meta.dir, "../../..");
    const violations = scanFontFloor(root);
    const msg = violations.map((v) => `${v.file}:${v.line} ${v.match} (${v.px}px)`).join("\n");
    expect(violations, msg).toEqual([]);
  });
});
