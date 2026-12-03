import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BasaltHero } from "../components/basalt-hero";
import { BasaltPrivacyGate } from "../components/basalt-privacy-gate";
import { BasaltSovereign } from "../components/basalt-sovereign";
import { WashiDualLens } from "../components/washi-dual-lens";
import { WashiSignalHorizon } from "../components/washi-signal-horizon";
import { loadDemoSnapshot } from "../domain/demo-fixture";
import { buildDualLensData } from "../domain/dual-lens";
import { buildSignalHorizon } from "../domain/signal-horizon";
import { heroVariants, home, proofVariants, shown, wayfinding } from "./home";
import { markdownFor } from "./machine";
import { routeByPath } from "./routes";

const root = resolve(import.meta.dir, "../..");

test("homepage and /index.md twin share locked hero, 5 sections, and 2-lane signage", () => {
  const hero = heroVariants[shown.hero];
  const proof = proofVariants[shown.proof];
  const md = markdownFor("/");

  expect(hero.title).toBe("Free & Open Source Agent Native Cookieless Analytics");
  expect(hero.frame).toBe("Get enterprise-grade traffic visibility that preserves privacy, shared with your agent, for free.");

  const texts = [
    hero.title, hero.frame, proof.title, proof.body, ...proof.points,
    home.privacyTitle, home.privacyBody, ...home.privacy,
    home.horizonTitle, home.horizonBody, wayfinding.title, wayfinding.body,
    home.sovereignTitle, home.oss,
  ];
  for (const text of texts) {
    expect(md).toContain(text);
    expect(text).not.toContain("\u2014");
  }

  expect(wayfinding.lanes.map((l) => l.role)).toEqual(["Marketers", "Tech Builders"]);
  for (const lane of wayfinding.lanes) {
    expect(md).toContain(`### ${lane.role}`);
    expect(lane.doors.length).toBe(4);
    for (const door of lane.doors) {
      expect(routeByPath(door.href), `missing route ${door.href}`).toBeDefined();
      expect(md).toContain(`[${door.label}](${door.href})`);
    }
  }
  expect(md).not.toContain("\u2014");
  expect(md).not.toContain("How a request is counted");
});

test("homepage components render cleanly and stay under 5000 chars", () => {
  const hero = heroVariants[shown.hero];
  const proof = proofVariants[shown.proof];
  const snap = loadDemoSnapshot();
  const ctas = { primaryHref: "/docs/quickstart", primaryLabel: "Deploy", primaryEvent: "deploy_click" as const, demoHref: "/demo", demoLabel: "Demo", demoEvent: "demo_click" as const };
  const html = [
    renderToStaticMarkup(createElement(BasaltHero, { title: hero.title, frame: hero.frame, ...ctas, heroCue: {}, ctaCue: {} })),
    renderToStaticMarkup(createElement(WashiDualLens, { title: proof.title, body: proof.body, points: proof.points, data: buildDualLensData(snap), dashboardHref: "/features/dashboard", demoHref: "/demo", demoLabel: "Demo", demoEvent: "demo_click", proofCue: {} })),
    renderToStaticMarkup(createElement(BasaltPrivacyGate, { title: home.privacyTitle, body: home.privacyBody, facts: home.privacy, privacyHref: "/features/privacy", docsHref: "/docs/data-and-privacy" })),
    renderToStaticMarkup(createElement(WashiSignalHorizon, { items: buildSignalHorizon(snap), title: home.horizonTitle, body: home.horizonBody, wayfindingTitle: wayfinding.title, wayfindingBody: wayfinding.body, lanes: wayfinding.lanes })),
    renderToStaticMarkup(createElement(BasaltSovereign, { title: home.sovereignTitle, body: home.oss, steps: home.steps, quota: { reqLimit: 100000, writeLimit: 100000, storageMb: 500, verifiedAt: "2026-12-01" }, ...ctas, githubUrl: "https://github.com/mackenziebowes/kokumi", ossPath: "/open-source" })),
  ].join("\n").replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

  expect(html).not.toContain("\u2014");
  expect(html).not.toContain("uppercase tracking-wide");
  expect(html).toContain(hero.title);
  expect(html).toContain("Marketers");
  expect(html).toContain("Tech Builders");

  for (const rel of [
    "src/pages/index.astro", "src/content/home.ts", "src/content/home-wayfinding.ts",
    "src/content/home-markdown.ts", "src/content/home.test.ts", "src/content/machine.ts",
    "src/components/basalt-hero.tsx", "src/components/washi-dual-lens.tsx",
    "src/components/basalt-privacy-gate.tsx", "src/components/washi-signal-horizon.tsx",
    "src/components/wayfinding-board.tsx", "src/domain/signal-horizon.ts",
  ]) {
    const len = readFileSync(resolve(root, rel), "utf8").length;
    expect(len, `${rel} (${len}) >= 5000`).toBeLessThan(5000);
  }
});
