import { expect, test } from "bun:test";
import { proofVariants, wayfinding } from "../content/home";
import { homeMarkdown } from "../content/home-markdown";
import { routeSpecs } from "../content/route-specs";
import {
  FIT_GOALS,
  INITIAL_FIT_STATE,
  SITE_HOSTS,
  goalFromThread,
  goalSpec,
  reduceFit,
  resolveArtifact,
  type FitGoal,
} from "./phase2-fit";

const PAGES = new Set(routeSpecs.filter((r) => r.kind === "page").map((r) => r.path));
const BANNED = ["\u2014", ".md twins", "88% BLIND", "free-tier load shedding", "Marketers", "Tech Builders"];

function clean(text: string, label: string) {
  for (const bad of BANNED) expect(text, `${label} has ${bad}`).not.toContain(bad);
}
const has = (s: string, parts: readonly string[]) => parts.forEach((p) => expect(s).toContain(p));

test("goalFromThread and reduceFit follow Phase 2 state machine rules", () => {
  expect(INITIAL_FIT_STATE).toEqual({ goal: "launch", host: "cloudflare" });
  expect(SITE_HOSTS.map((h) => [h.id, h.label])).toEqual([
    ["cloudflare", "Cloudflare"],
    ["other", "Any other host"],
    ["no_deploy", "I don't deploy"],
  ]);

  for (const g of ["launch", "agent", "privacy", "team"] as const) expect(goalFromThread(g)).toBe(g);
  for (const x of ["overview", null, "unknown"]) expect(goalFromThread(x)).toBe("launch");

  const s1 = reduceFit(INITIAL_FIT_STATE, { type: "select_goal", goal: "privacy" });
  expect(s1).toEqual({ goal: "privacy", host: "other" });
  const s2 = reduceFit(s1, { type: "select_host", host: "cloudflare" });
  expect(s2).toEqual({ goal: "privacy", host: "cloudflare" });
  const s3 = reduceFit(s2, { type: "from_thread", thread: "team" });
  expect(s3).toEqual({ goal: "team", host: "no_deploy" });
  expect(reduceFit(s3, { type: "from_thread", thread: "overview" })).toEqual(INITIAL_FIT_STATE);
  expect(goalSpec("agent").defaultLens).toBe("agent");
  expect(goalSpec("launch").defaultLens).toBe("human");
});

test("resolveArtifact covers every goal x host with concrete artifacts and page routes", () => {
  const goals: readonly FitGoal[] = ["launch", "agent", "privacy", "team"];
  for (const goal of goals) {
    const spec = goalSpec(goal);
    expect(PAGES.has(spec.primaryLink.href)).toBe(true);
    expect(PAGES.has(spec.secondaryLink.href)).toBe(true);
    clean(`${spec.label} ${spec.question} ${spec.outcome}`, goal);

    const cf = resolveArtifact({ goal, host: "cloudflare" });
    expect(cf.code).toContain("kokumi onboard && kokumi handover");
    expect(cf.boundary).toContain("crates/kokumi-core");
    expect(PAGES.has(cf.actionLink.href)).toBe(true);

    const other = resolveArtifact({ goal, host: "other" });
    has(other.code, ['<script defer src="https://k.example.com/visit.js" data-endpoint="https://k.example.com"></script>', "/go/", "kokumi link add", "?_k="]);
    expect(other.boundary).toContain("crates/kokumi-core");
    expect(PAGES.has(other.actionLink.href)).toBe(true);

    const noDeploy = resolveArtifact({ goal, host: "no_deploy" });
    expect(noDeploy.code.split("\n")).toHaveLength(4);
    has(noDeploy.code, ["/go/", "kokumi link add x/launch --target /", "kokumi handover", "https://kokumi.mackenziebowes.com/docs/quickstart | /demo"]);
    expect(noDeploy.actionLink.href).toBe("/waitlist");
    expect(noDeploy.secondaryAction?.href).toBe("/demo");
    expect(PAGES.has(noDeploy.actionLink.href)).toBe(true);
  }
  has(resolveArtifact({ goal: "launch", host: "cloudflare" }).code, ["kokumi link add x/launch --target /", "kokumi post --day 7", "kokumi campaigns --since 14d --json"]);
  has(resolveArtifact({ goal: "team", host: "cloudflare" }).code, ["kokumi moved --json", "kokumi campaigns --json"]);
  expect(FIT_GOALS).toHaveLength(4);
});

test("home proof, wayfinding, and homeMarkdown obey Phase 2 contracts", () => {
  const proof = proofVariants["fixture-demo"];
  expect(proof.title).toBe("See if Kokumi fits your site and agent.");
  clean([proof.title, proof.body, ...proof.points].join(" "), "proof");

  for (const lane of wayfinding.lanes) {
    clean(`${lane.role} ${lane.summary}`, lane.role);
    for (const door of lane.doors) {
      expect(PAGES.has(door.href), `non-page route ${door.href}`).toBe(true);
      clean(`${door.label} ${door.detail}`, door.href);
    }
  }

  const md = homeMarkdown();
  expect(md).not.toContain("\u2014");
  clean(md.slice(0, md.indexOf("## Cookieless Privacy")), "homeMarkdown Phase 2");
  for (const g of FIT_GOALS) expect(md).toContain(g.label);
  for (const h of SITE_HOSTS) expect(md).toContain(h.label);
  expect(md.indexOf("### Goals")).toBeLessThan(md.indexOf("## Cookieless Privacy"));
  expect(md).not.toContain(wayfinding.title);
  has(md, ["/go/", "kokumi link add", "kokumi campaigns", "?_k="]);
});
