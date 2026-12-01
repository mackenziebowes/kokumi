import { describe, expect, test } from "bun:test";
import { docsLoadouts } from "../content/docs-loadouts";
import type { BriefingIoPort } from "../ports/briefing-io";
import {
  compileAgentBriefing,
  executeBriefingCopy,
  formatTokens,
  initialSelection,
  nextBriefingState,
  toggleLoadoutItem,
  type BriefingCopyState,
} from "./doc-loadout";

describe("doc-loadout delta compiler and state machine", () => {
  const cliSpec = docsLoadouts["/docs/cli"];

  test("transitions idle -> fetching -> copied -> idle and guards double requests", () => {
    let s: BriefingCopyState = { kind: "idle" };
    s = nextBriefingState(s, { type: "COPY_REQUESTED", now: 100 });
    expect(s).toEqual({ kind: "fetching", startedAt: 100 });

    expect(nextBriefingState(s, { type: "COPY_REQUESTED", now: 200 })).toEqual(s);

    s = nextBriefingState(s, { type: "COPY_SUCCEEDED", source: "live-md", tokens: 950 });
    expect(s).toEqual({ kind: "copied", source: "live-md", tokens: 950 });

    s = nextBriefingState(s, { type: "RESET" });
    expect(s).toEqual({ kind: "idle" });
  });

  test("prunes toggled prerequisite items into skip directives", () => {
    let sel = initialSelection(cliSpec);
    expect(sel["read-token"]).toBe("need");
    sel = toggleLoadoutItem(sel, "read-token");
    expect(sel["read-token"]).toBe("have");

    const env = compileAgentBriefing({
      spec: cliSpec,
      selection: sel,
      markdown: "# Body\nRun health.",
      origin: "https://kokumi.dev",
    });

    expect(env).toContain("Canonical Markdown: https://kokumi.dev/docs/cli.md");
    expect(env).toContain("Index: https://kokumi.dev/llms.txt");
    expect(env).toContain("Already have (skip setup for): READ_TOKEN");
    expect(env).toContain("Still needed: Rust toolchain, kokumi init");
    expect(env).toContain(cliSpec.doneGate.command);
    expect(env).toContain("# Body\nRun health.");
    expect(formatTokens(1250)).toBe("1.3k tok");
    expect(formatTokens(840)).toBe("840 tok");
  });

  test("executeBriefingCopy uses live .md twin, falls back cleanly, and reports clipboard errors", async () => {
    const sel = initialSelection(cliSpec);
    const livePort: BriefingIoPort = {
      fetchMarkdownTwin: async () => ({ ok: true, markdown: "# Live MD" }),
      writeClipboard: async () => ({ ok: true }),
    };
    const evLive = await executeBriefingCopy(livePort, {
      spec: cliSpec,
      selection: sel,
      fallbackMarkdown: "# Fallback",
      origin: "https://kokumi.dev",
    });
    expect(evLive.type).toBe("COPY_SUCCEEDED");
    if (evLive.type === "COPY_SUCCEEDED") expect(evLive.source).toBe("live-md");

    const fallbackPort: BriefingIoPort = {
      fetchMarkdownTwin: async () => ({ ok: false }),
      writeClipboard: async () => ({ ok: true }),
    };
    const evFallback = await executeBriefingCopy(fallbackPort, {
      spec: cliSpec,
      selection: sel,
      fallbackMarkdown: "# Fallback",
      origin: "https://kokumi.dev",
    });
    if (evFallback.type === "COPY_SUCCEEDED") expect(evFallback.source).toBe("fallback-md");

    const deniedPort: BriefingIoPort = {
      fetchMarkdownTwin: async () => ({ ok: true, markdown: "# Live MD" }),
      writeClipboard: async () => ({ ok: false, reason: "clipboard-denied" }),
    };
    const evErr = await executeBriefingCopy(deniedPort, {
      spec: cliSpec,
      selection: sel,
      fallbackMarkdown: "# Fallback",
      origin: "https://kokumi.dev",
    });
    expect(evErr).toEqual({ type: "COPY_FAILED", reason: "clipboard-denied" });
  });

  test("all 5 docs loadouts are populated with zero em dashes or meridian", () => {
    const paths = ["/docs/quickstart", "/docs/self-hosting", "/docs/cli", "/docs/api", "/docs/data-and-privacy"] as const;
    for (const p of paths) {
      const spec = docsLoadouts[p];
      expect(spec.items.length).toBeGreaterThanOrEqual(2);
      expect(spec.guardrails.length).toBeGreaterThanOrEqual(2);
      const raw = JSON.stringify(spec);
      expect(raw.includes("\u2014")).toBe(false);
      expect(raw.toLowerCase()).not.toContain("meridian");
    }
  });
});
