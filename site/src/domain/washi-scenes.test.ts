import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { SizeMm } from "@mbsi/material-engine/washi";
import { WashiDualLens } from "../components/washi-dual-lens";
import { WashiSignalHorizon } from "../components/washi-signal-horizon";
import { loadDemoSnapshot } from "./demo-fixture";
import { buildDualLensData } from "./dual-lens";
import { buildSignalHorizon } from "./signal-horizon";
import { washiSceneFor, type WashiSceneKind } from "./washi-scenes";

// @mbsi/material-engine/washi evaluates GPUBufferUsage at load time.
(globalThis as { GPUBufferUsage?: unknown }).GPUBufferUsage ??= { STORAGE: 128, COPY_DST: 8, COPY_SRC: 4 };
const { MAX_KEEP_CLEAR, resolveBrass, resolveStipple, resolveStrokes } = await import("@mbsi/material-engine/washi");

const PX_TO_MM = 25.4 / 96;
const PLATES: readonly [string, SizeMm][] = [
  ["desktop", { widthMm: 1440 * PX_TO_MM, heightMm: 900 * PX_TO_MM }],
  ["mobile", { widthMm: 375 * PX_TO_MM, heightMm: 812 * PX_TO_MM }],
];
const KINDS: readonly WashiSceneKind[] = ["dual-lens", "signal-horizon"];

function inPlate(x: number, y: number, plate: SizeMm): boolean {
  return Number.isFinite(x) && Number.isFinite(y) && x >= 0 && x <= plate.widthMm && y >= 0 && y <= plate.heightMm;
}

describe("washi scenes domain invariants", () => {
  for (const kind of KINDS) {
    const cfg = washiSceneFor(kind);
    for (const [label, plate] of PLATES) {
      test(`${kind} stays bounded and sleeps on ${label}`, () => {
        expect(cfg.fallbackColor).toBe("transparent");
        expect(cfg.paper).toBe("kozo-noise");
        expect(cfg.flow).toBe("diffusion");
        expect(cfg.scale.flowTexelsPerMm <= 2 && cfg.scale.paperTexelsPerMm <= 4).toBe(true);
        expect(cfg.scrubMs).toBeGreaterThan(0);
        const strokes = resolveStrokes(cfg.composition, plate, cfg.framing);
        expect(strokes.length).toBeGreaterThanOrEqual(10);
        expect(strokes[0]!.points.length).toBeGreaterThanOrEqual(30);
        for (const s of strokes) {
          expect(s.points.length).toBeGreaterThanOrEqual(4);
          expect(s.widthMm > 0 && s.speedMmPerS > 0).toBe(true);
          for (const p of s.points) expect(inPlate(p.x, p.y, plate)).toBe(true);
        }

        const stipple = resolveStipple(cfg.stipple, plate, cfg.framing);
        expect(stipple.length).toBeGreaterThan(0);
        for (const op of stipple) {
          switch (op.kind) {
            case "area":
              expect(op.breatheHz).toBe(0);
              expect(inPlate(op.bounds.x, op.bounds.y, plate)).toBe(true);
              expect(inPlate(op.bounds.x + op.bounds.width, op.bounds.y + op.bounds.height, plate)).toBe(true);
              break;
            case "gradient": expect(op.driftHz).toBe(0); break;
            case "stroke":
              expect(op.flowSpeed).toBe(0);
              for (const p of op.points) expect(inPlate(p.x, p.y, plate)).toBe(true);
              break;
            default: throw new Error(`Unhandled op: ${JSON.stringify(op)}`);
          }
        }

        const checkIn = (x: number, y: number) => expect(inPlate(x, y, plate)).toBe(true);
        const brass = resolveBrass(cfg.brass, plate, cfg.framing);
        expect(brass.length).toBeGreaterThan(0);
        for (const h of brass) {
          for (const pr of h.prims) {
            if (pr.kind === "line") {
              checkIn(pr.a.x, pr.a.y);
              checkIn(pr.b.x, pr.b.y);
            } else {
              expect(Number.isFinite(pr.r) && pr.r > 0).toBe(true);
              checkIn(pr.c.x, pr.c.y);
              for (let k = 0; k <= 8; k++) {
                const a = pr.start + (pr.sweep * k) / 8;
                checkIn(pr.c.x + pr.r * Math.cos(a), pr.c.y + pr.r * Math.sin(a));
              }
            }
          }
        }
      });
    }
  }
});

const snap = loadDemoSnapshot();
describe("washi SSR", () => {
  test("mounts Washi plate", () => {
    const dualHtml = renderToStaticMarkup(createElement(WashiDualLens, {
      title: "Human glance.", body: "One ledger.", data: buildDualLensData(snap),
      dashboardHref: "/features/dashboard", demoHref: "/demo", demoLabel: "Open demo", demoEvent: "demo_click", proofCue: {},
    }));
    const horizonHtml = renderToStaticMarkup(createElement(WashiSignalHorizon, { items: buildSignalHorizon(snap) }));

    for (const [name, html, expectedKeepClear] of [
      ["dual-lens", dualHtml, 3],
      ["signal-horizon", horizonHtml, 2],
    ] as const) {
      expect(html, `${name} canvas`).toContain("<canvas");
      const keepClearCount = html.match(/data-keep-clear/g)?.length ?? 0;
      expect(keepClearCount, `${name} keep-clear`).toBe(expectedKeepClear);
      expect(keepClearCount).toBeLessThanOrEqual(MAX_KEEP_CLEAR);
      expect(html).not.toContain("meridian-spine");
      expect(html).not.toContain("meridian-ticks");
      expect(html).not.toContain("\u2014");
    }
  });
});
