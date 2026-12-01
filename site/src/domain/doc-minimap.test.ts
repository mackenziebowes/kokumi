import { describe, expect, test } from "bun:test";
import { docsCliSpec } from "../content/docs-cli";
import {
  minimapInitial,
  minimapProgress,
  minimapReduce,
  resolveActiveId,
  sectionsFromDocSpec,
  type MinimapSection,
} from "./doc-minimap";

const sample: MinimapSection[] = [
  { id: "setup", heading: "Setup", index: 1, weight: 2, hasCode: true, hasTable: false },
  { id: "flags", heading: "Flags", index: 2, weight: 4, hasCode: false, hasTable: true },
  { id: "exits", heading: "Exit codes", index: 3, weight: 1, hasCode: false, hasTable: false },
];

describe("doc-minimap state machine", () => {
  test("initializes from valid hash or defaults to first section", () => {
    expect(minimapInitial(sample).activeId).toBe("setup");
    expect(minimapInitial(sample, "#flags").activeId).toBe("flags");
    expect(minimapInitial(sample, "#missing").activeId).toBe("setup");
  });

  test("resolves active section in document order and locks last section at bottom", () => {
    expect(resolveActiveId(sample, ["exits", "flags"], false, "setup")).toBe("flags");
    expect(resolveActiveId(sample, ["setup"], true, "setup")).toBe("exits");
    expect(resolveActiveId(sample, [], false, "flags")).toBe("flags");
  });

  test("locks activeId during jump until jump_settled", () => {
    let state = minimapInitial(sample);
    state = minimapReduce(state, { type: "toggle_drawer" });
    expect(state.drawerOpen).toBe(true);

    state = minimapReduce(state, { type: "jump", id: "exits" });
    expect(state.activeId).toBe("exits");
    expect(state.drawerOpen).toBe(false);
    expect(state.mode).toEqual({ kind: "jumping", targetId: "exits" });

    state = minimapReduce(state, { type: "intersect", id: "flags", isIntersecting: true });
    expect(state.activeId).toBe("exits");

    state = minimapReduce(state, { type: "jump_settled" });
    expect(state.mode).toEqual({ kind: "tracking" });
  });

  test("computes progress and maps DocSpec sections with density weights", () => {
    let state = minimapInitial(sample);
    expect(minimapProgress(state)).toBe(33);
    state = minimapReduce(state, { type: "scroll_edge", atBottom: true });
    expect(state.activeId).toBe("exits");
    expect(minimapProgress(state)).toBe(100);

    const cliSections = sectionsFromDocSpec(docsCliSpec);
    expect(cliSections.length).toBe(docsCliSpec.sections.length);
    expect(cliSections[0].hasCode).toBe(true);
    expect(cliSections[2].hasTable).toBe(true);
    expect(cliSections[2].weight).toBe(3);
  });
});
