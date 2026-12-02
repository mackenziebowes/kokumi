import { describe, expect, test } from "bun:test";
import { apiReadCodex } from "../content/codex-api-read";
import { apiStatusCodex, apiWriteCodex } from "../content/codex-api-write";
import { cliCommandCount, cliCommandsCodex } from "../content/codex-cli-commands";
import { cliExitsCodex } from "../content/codex-cli-exits";
import { docsApiSpec } from "../content/docs-api";
import { docsCliSpec } from "../content/docs-cli";
import { sectionsFromDocSpec } from "./doc-minimap";
import { docMarkdown } from "./doc-page";
import {
  codexGroupToMarkdown,
  codexInitial,
  filterCodexEntries,
  findCodexEntry,
  reduceCodex,
} from "./reference-codex";

const cliGroups = [cliCommandsCodex, cliExitsCodex];
const apiGroups = [apiReadCodex, apiWriteCodex, apiStatusCodex];

describe("reference-codex state machine and contracts", () => {
  test("initializes from hash when matched and falls back cleanly", () => {
    const matched = codexInitial(cliGroups, "#exit-4");
    expect(matched.expandedId).toBe("exit-4");
    expect(matched.audience).toBe("human");

    const unmatched = codexInitial(cliGroups, "#nonexistent");
    expect(unmatched.expandedId).toBeNull();
  });

  test("toggles, switches audience, and syncs hash cleanly", () => {
    let state = codexInitial(cliGroups);
    state = reduceCodex(state, { type: "toggle", id: "cmd-health" }, cliGroups);
    expect(state.expandedId).toBe("cmd-health");

    state = reduceCodex(state, { type: "toggle", id: "cmd-health" }, cliGroups);
    expect(state.expandedId).toBeNull();

    state = reduceCodex(state, { type: "set_audience", audience: "agent" }, cliGroups);
    expect(state.audience).toBe("agent");

    state = reduceCodex(state, { type: "sync_hash", hash: "#exit-3" }, cliGroups);
    expect(state.expandedId).toBe("exit-3");
  });

  test("jump clears incompatible search filter and opens linked entry", () => {
    let state = codexInitial(apiGroups);
    state = reduceCodex(state, { type: "set_query", query: "/api/v1/counts" }, apiGroups);
    expect(filterCodexEntries(apiReadCodex.entries, state.query).length).toBe(1);

    state = reduceCodex(state, { type: "jump", id: "status-409" }, apiGroups);
    expect(state.expandedId).toBe("status-409");
    expect(state.query).toBe("");
  });

  test("CLI and API codex links resolve within page groups and contain zero em dashes or meridian", () => {
    for (const groups of [cliGroups, apiGroups]) {
      const md = groups.map(codexGroupToMarkdown).join("\n");
      expect(md.includes("\u2014")).toBe(false);
      expect(md.toLowerCase().includes("meridian")).toBe(false);
      for (const group of groups) {
        for (const entry of group.entries) {
          for (const link of entry.linksTo ?? []) {
            expect(findCodexEntry(groups, link.id)).toBeDefined();
          }
        }
      }
    }
    expect(cliCommandsCodex.entries.length).toBe(cliCommandCount);
    expect(cliCommandCount).toBe(16);
    expect(cliExitsCodex.entries.length).toBe(6);
    expect(apiReadCodex.entries.length).toBe(13);
    expect(apiWriteCodex.entries.length).toBe(2);
    expect(apiStatusCodex.entries.length).toBe(4);
  });

  test("minimap and markdown preserve codex weights and sections", () => {
    const cliMinimap = sectionsFromDocSpec(docsCliSpec);
    expect(cliMinimap.find((s) => s.id === "commands")?.hasTable).toBe(true);
    const apiMinimap = sectionsFromDocSpec(docsApiSpec);
    expect(apiMinimap.find((s) => s.id === "status-codes")?.hasTable).toBe(true);
    expect(docMarkdown(docsApiSpec)).toContain("## Auth, scope, and replay status codes");
  });
});
