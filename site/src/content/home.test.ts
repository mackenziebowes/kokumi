import { expect, test } from "bun:test";
import { readFileSync as rf } from "fs";
import { resolve as rp } from "path";
import { createElement as ce } from "react";
import { renderToStaticMarkup as rtsm } from "react-dom/server";
import { BasaltHero as H } from "../components/basalt-hero";
import { BasaltPrivacyGate as P } from "../components/basalt-privacy-gate";
import { BasaltSovereign as S } from "../components/basalt-sovereign";
import { WashiDualLens as D } from "../components/washi-dual-lens";
import { WashiSignalHorizon as W } from "../components/washi-signal-horizon";
import { loadDemoSnapshot as snap0 } from "../domain/demo-fixture";
import { buildDualLensData as dual } from "../domain/dual-lens";
import { STEERING_CHIPS as chips } from "../domain/phase1-explainer";
import * as P2 from "../domain/phase2-fit";
import { buildSignalHorizon as hor } from "../domain/signal-horizon";
import { AGENT_HANDOFF_PROMPT as PROMPT } from "../domain/sovereign-limits";
import { heroVariants, home as m, proofVariants, shown } from "./home";
import { markdownFor } from "./machine";
import { routeByPath } from "./routes";

const r = (c: any, p: any) => rtsm(ce(c, p)).replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
const page = (u: string) => expect(routeByPath(u)?.kind, u).toBe("page");
const ban = (s: string, a: string[]) => a.forEach((x) => expect(s).not.toContain(x));
const has = (s: string, a: string[]) => a.forEach((x) => expect(s).toContain(x));
const h = heroVariants[shown.hero], p = proofVariants[shown.proof], legacy = ["\u2014", "Marketers", "Tech Builders"];

test("home and /index.md share hero, fit goals, and 5 sections", () => {
  const md = markdownFor("/"), pv = m.privacy.join(" ");
  expect(h.title).toBe("Know who actually read your site, human or AI.");
  expect(h.frame).toBe("Dark traffic splits cleanly into real human readers and verified AI crawlers. No cookie banners, and one live board shared with your coding agent.");
  expect(p.title).toBe("See if Kokumi fits your site and agent.");
  expect(m.sovereignTitle).toBe("Hand analytics to your agent.");
  expect(m.oss.toLowerCase()).toContain("no surprise billing on viral spikes");
  has(pv, ["/go/"]);
  ban(pv, ["geo_hits"]);
  const copy = [h.title, h.frame, p.title, p.body, ...p.points, m.privacyTitle, m.privacyBody, ...m.privacy, m.horizonTitle, m.horizonBody, m.sovereignTitle, m.oss];
  has(md, [...copy, PROMPT, "/go/", "kokumi link add", "kokumi campaigns"]);
  ban(copy.join(""), ["\u2014"]);
  for (const g of P2.FIT_GOALS) {
    for (const l of [g.primaryLink, g.secondaryLink]) { page(l.href); expect(md).toContain(`[${l.label}](${l.href})`); }
    has(md, [g.label, g.outcome]);
    for (const s of P2.SITE_HOSTS) { const a = P2.resolveArtifact({ goal: g.id, host: s.id }); page(a.actionLink.href); a.secondaryAction && page(a.secondaryAction.href); }
  }
  ban(md, [...legacy, "How a request is counted", "free-tier load shedding"]);
});

test("home components render cleanly under 5000 chars", () => {
  const snap = snap0(), demo = { demoHref: "/demo", demoLabel: "Demo", demoEvent: "demo_click" };
  const hero = r(H, { title: h.title, frame: h.frame, heroCue: {} });
  const html = [hero, r(D, { title: p.title, body: p.body, points: p.points, data: dual(snap), dashboardHref: "/features/dashboard", ...demo, proofCue: {} }), r(P, { title: m.privacyTitle, body: m.privacyBody, facts: m.privacy, privacyHref: "/features/privacy", docsHref: "/docs/data-and-privacy" }), r(W, { items: hor(snap), title: m.horizonTitle, body: m.horizonBody }), r(S, { title: m.sovereignTitle, body: m.oss, steps: m.steps, quota: { reqLimit: 1e5, writeLimit: 1e5, storageMb: 500, verifiedAt: "2026-12-01" }, primaryHref: "/docs/quickstart", primaryLabel: "Deploy", primaryEvent: "deploy_click", ...demo, githubUrl: "https://github.com/mackenziebowes/kokumi", ossPath: "/open-source" })].join("\n");
  ban(hero, ["Deploy free on your Cloudflare", "See the live demo", "88% BLIND", "CF EDGE"]);
  expect(chips.length).toBe(4);
  has(hero, chips.map((c) => c.question));
  expect(html.match(/id="wayfinding"/g)?.length).toBe(1);
  ban(html, [...legacy, ".md twins", "uppercase tracking-wide", "free-tier load shedding", "HARD SHED"]);
  has(html, [h.title, "Copy agent prompt", "No surprise billing on viral spikes"]);
  [
    ["pages", "astro", "index"],
    ["content", "ts", "home home-wayfinding home-markdown home.test machine"],
    ["components", "tsx", "basalt-hero washi-dual-lens fit-goal-picker fit-artifact-card basalt-privacy-gate washi-signal-horizon wayfinding-board sovereign-guard-panel murmuration-canvas"],
    ["domain", "ts", "signal-horizon phase1-explainer phase2-fit phase2-fit-artifacts sovereign-limits"],
  ].flatMap(([d, e, s]) => s.split(" ").map((f) => `${d}/${f}.${e}`)).forEach((f) => expect(rf(rp(import.meta.dir, "../../src", f), "utf8").length, f).toBeLessThan(5000));
});
