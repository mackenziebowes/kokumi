import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createMemoryQuestStorage } from "../adapters/local-quest-storage";
import { DocsPrevNext } from "../components/docs-prev-next";
import { DocsQuestRail } from "../components/docs-quest-rail";
import { QuickstartObjectives } from "../components/quickstart-objectives";
import { docNodes } from "../content/docs-quest-data";
import { routeByPath } from "../content/routes";
import {
  buildAgentHandoff,
  initialQuestState,
  parseQuestState,
  progressionFor,
  questPhase,
  questProgress,
  reduceQuest,
  serializeQuestState,
} from "./docs-quest";

describe("docs-quest causal track and evidence-staged objectives", () => {
  test("transitions pending -> staged -> confirmed and never downgrades confirmed on copy", () => {
    let s = initialQuestState();
    expect(questPhase(s)).toBe("idle");
    expect(questProgress(s)).toEqual({ confirmed: 0, staged: 0, total: 4 });

    s = reduceQuest(s, { type: "stage_from_copy", id: "add-script", now: 10 });
    expect(s.objectives["add-script"]).toEqual({ kind: "staged", at: 10 });
    expect(questPhase(s)).toBe("in_progress");

    s = reduceQuest(s, { type: "toggle_confirm", id: "add-script", now: 20 });
    expect(s.objectives["add-script"]).toEqual({ kind: "confirmed", at: 20 });

    s = reduceQuest(s, { type: "stage_from_copy", id: "add-script", now: 30 });
    expect(s.objectives["add-script"]).toEqual({ kind: "confirmed", at: 20 });

    for (const id of ["verify-ingest", "name-page", "read-api"] as const) {
      s = reduceQuest(s, { type: "toggle_confirm", id, now: 40 });
    }
    expect(questPhase(s)).toBe("complete");

    s = reduceQuest(s, { type: "reset" });
    expect(questPhase(s)).toBe("idle");
  });

  test("round-trips persistence and tolerates malformed storage", () => {
    const store = createMemoryQuestStorage();
    const s = reduceQuest(initialQuestState(), { type: "toggle_confirm", id: "add-script", now: 55 });
    store.write(serializeQuestState(s));
    expect(parseQuestState(store.read())).toEqual(s);

    expect(parseQuestState("{bad json")).toEqual(initialQuestState());
    expect(parseQuestState(JSON.stringify({ version: 99 }))).toEqual(initialQuestState());
  });

  test("separates linear causal questline from orthogonal codex and resolves valid routes", () => {
    expect(progressionFor("/docs/quickstart").prev).toBeNull();
    expect(progressionFor("/docs/quickstart").next?.path).toBe("/docs/self-hosting");
    expect(progressionFor("/docs/self-hosting").prev?.path).toBe("/docs/quickstart");
    expect(progressionFor("/docs/self-hosting").next?.path).toBe("/docs/api");
    expect(progressionFor("/docs/cli").prev?.path).toBe("/docs/api");
    expect(progressionFor("/docs/cli").next).toBeNull();

    const priv = progressionFor("/docs/data-and-privacy");
    expect(priv.current?.kind).toBe("codex");
    expect(priv.prev).toBeNull();
    expect(priv.next).toBeNull();

    for (const node of docNodes) {
      expect(routeByPath(node.path)?.path).toBe(node.path);
    }
  });

  test("buildAgentHandoff emits only unconfirmed objectives and SSR renders safely", () => {
    let s = initialQuestState();
    s = reduceQuest(s, { type: "toggle_confirm", id: "add-script", now: 1 });
    s = reduceQuest(s, { type: "stage_from_copy", id: "name-page", now: 2 });

    const brief = buildAgentHandoff(s, "https://kokumi.dev");
    expect(brief).not.toContain("Add /visit.js script tag");
    expect(brief).toContain("Optional: name editorial pages (snippet copied, unconfirmed)");
    expect(brief).toContain("https://kokumi.dev/docs/quickstart.md");
    expect(brief).toContain("/go/<channel>/<slug>");
    expect(brief).toContain("kokumi link add x/launch --target /");
    expect(brief).toContain("kokumi campaigns --json");

    let allDone = s;
    for (const id of ["verify-ingest", "name-page", "read-api"] as const) {
      allDone = reduceQuest(allDone, { type: "toggle_confirm", id, now: 3 });
    }
    const doneBrief = buildAgentHandoff(allDone, "https://kokumi.dev");
    expect(doneBrief).toContain("kokumi health");
    expect(doneBrief).toContain("/go/<channel>/<slug>");
    expect(doneBrief).toContain("kokumi link add x/launch --target /");
    expect(doneBrief).toContain("kokumi campaigns --json");

    const railHtml = renderToStaticMarkup(createElement(DocsQuestRail, { currentPath: "/docs/quickstart" }));
    const prevNextHtml = renderToStaticMarkup(createElement(DocsPrevNext, { currentPath: "/docs/api" }));
    const objHtml = renderToStaticMarkup(createElement(QuickstartObjectives));
    expect(railHtml).toContain("Quickstart");
    expect(prevNextHtml).toContain("Self-hosting");
    expect(prevNextHtml).toContain("CLI and agent skills");
    expect(objHtml).toContain("0/4 confirmed");
  });
});
