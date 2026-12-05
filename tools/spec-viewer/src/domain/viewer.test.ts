import { describe, expect, test } from "vitest"
import { loadFeatureCorpus } from "../adapters/notes-corpus.ts"
import { parseMarkdownAst } from "./ast.ts"
import { buildCorpus } from "./corpus.ts"
import { parseInline } from "./inline.ts"
import { createInitialState, reduceViewer, visibleWindow } from "./viewer-state.ts"

describe("parseMarkdownAst", () => {
  test("parses headings, trails, lists, quotes, code and skips rules", () => {
    const md = [
      "# Title",
      "",
      "---",
      "## Section",
      "Paragraph with `code` and **bold**.",
      "",
      "- Bullet one",
      "> A quote line",
      "```rust",
      "fn main() {}",
      "```",
    ].join("\n")

    const nodes = parseMarkdownAst("doc", md)
    expect(nodes.map((n) => n.kind)).toEqual([
      "heading",
      "heading",
      "paragraph",
      "list-item",
      "quote",
      "code",
    ])
    expect(nodes[2]?.trail).toEqual(["Title", "Section"])
    expect(nodes[5]).toMatchObject({ kind: "code", lang: "rust", code: "fn main() {}" })
  })
})

describe("parseInline", () => {
  test("splits inline code, bold, and italic spans", () => {
    expect(parseInline("Run `kokumi` for **fast** *truth*.")).toEqual([
      { kind: "text", value: "Run " },
      { kind: "code", value: "kokumi" },
      { kind: "text", value: " for " },
      { kind: "bold", value: "fast" },
      { kind: "text", value: " " },
      { kind: "italic", value: "truth" },
      { kind: "text", value: "." },
    ])
  })
})

describe("viewer state machine", () => {
  const docs = buildCorpus({
    "./a-jbtd.md": "# Fractal JTBD-Grid: Alpha\n\nFirst para.\n\nSecond para.",
    "./a-ladders.md": "# The Ladder Results: Alpha\n\nLadder para.",
  })

  test("navigates nodes, rolls across docs, tracks completion, and adjusts density", () => {
    let state = createInitialState(docs)
    expect(state).toMatchObject({ docIndex: 0, nodeIndex: 0, windowSize: 1 })

    state = reduceViewer(state, { type: "more-nodes" }, docs)
    state = reduceViewer(state, { type: "more-nodes" }, docs)
    expect(state.windowSize).toBe(3)
    expect(visibleWindow(docs[0].nodes, 1, 3).items.map((x) => x.index)).toEqual([0, 1, 2])

    state = reduceViewer(state, { type: "fewer-nodes" }, docs)
    expect(state.windowSize).toBe(2)

    state = reduceViewer(state, { type: "next-node" }, docs)
    state = reduceViewer(state, { type: "next-node" }, docs)
    expect(state.nodeIndex).toBe(2)

    state = reduceViewer(state, { type: "next-node" }, docs)
    expect(state.docIndex).toBe(1)
    expect(state.nodeIndex).toBe(0)
    expect(state.completedDocIds).toEqual(["a-jbtd"])

    state = reduceViewer(state, { type: "prev-node" }, docs)
    expect(state.docIndex).toBe(0)
    expect(state.nodeIndex).toBe(2)
  })

  test("filters by docKind and resets progress", () => {
    let state = createInitialState(docs)
    state = reduceViewer(state, { type: "set-filter", filter: "ladders" }, docs)
    expect(state.filter).toBe("ladders")
    expect(state.docIndex).toBe(0)

    state = reduceViewer(state, { type: "next-node" }, docs)
    state = reduceViewer(state, { type: "next-node" }, docs)
    expect(state.completedDocIds).toEqual(["a-ladders"])

    state = reduceViewer(state, { type: "reset-progress" }, docs)
    expect(state.completedDocIds).toEqual([])
    expect(state.nodeIndex).toBe(0)
  })
})

describe("loadFeatureCorpus", () => {
  test("loads all 16 real feature spec documents from notes/features", () => {
    const corpus = loadFeatureCorpus()
    expect(corpus).toHaveLength(16)
    for (const doc of corpus) {
      expect(doc.nodes.length).toBeGreaterThan(0)
    }
  })
})
