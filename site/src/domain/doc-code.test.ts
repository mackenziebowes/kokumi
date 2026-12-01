import { describe, expect, test } from "bun:test";
import {
  docCodeMarkdown,
  nextCopyState,
  scopeBadge,
  type CopyState,
  type DocCodeSpec,
} from "./doc-code";

describe("doc-code state machine and markdown contract", () => {
  test("transitions idle -> confirmed -> staged and tracks copy count", () => {
    let state: CopyState = { status: "idle" };
    state = nextCopyState(state, { type: "COPY_OK" });
    expect(state).toEqual({ status: "confirmed", count: 1 });

    state = nextCopyState(state, { type: "SETTLE" });
    expect(state).toEqual({ status: "staged", count: 1 });

    state = nextCopyState(state, { type: "COPY_OK" });
    expect(state).toEqual({ status: "confirmed", count: 2 });

    state = nextCopyState(state, { type: "SETTLE" });
    expect(state).toEqual({ status: "staged", count: 2 });
  });

  test("transitions failed -> idle on settle and ignores idle settle", () => {
    const failed = nextCopyState({ status: "idle" }, { type: "COPY_ERR" });
    expect(failed).toEqual({ status: "failed" });
    expect(nextCopyState(failed, { type: "SETTLE" })).toEqual({ status: "idle" });
    expect(nextCopyState({ status: "idle" }, { type: "SETTLE" })).toEqual({ status: "idle" });
  });

  test("maps scope variants to semantic badges", () => {
    expect(scopeBadge({ kind: "read" })).toEqual({ label: "READ", tone: "verified" });
    expect(scopeBadge({ kind: "mutate", reversible: true })).toEqual({
      label: "MUTATE",
      tone: "claimed",
    });
    expect(scopeBadge({ kind: "mutate", reversible: false })).toEqual({
      label: "MUTATE · IRREVERSIBLE",
      tone: "claimed",
    });
    expect(scopeBadge({ kind: "embed" })).toEqual({ label: "EMBED", tone: "human" });
  });

  test("renders clean fenced markdown plus metadata blockquote without em dashes", () => {
    const plain: DocCodeSpec = { lang: "sh", content: "kokumi health\n" };
    expect(docCodeMarkdown(plain)).toBe("```sh\nkokumi health\n```");

    const rich: DocCodeSpec = {
      lang: "sh",
      content: "curl -sS -H \"Authorization: Bearer $READ_TOKEN\" https://example.com/api/v1/counts",
      scope: { kind: "read" },
      placeholders: ["$READ_TOKEN", "example.com"],
      expectedSignal: { code: "HTTP 200", proof: "JSON with from, edge[], and beacon[]" },
    };
    const md = docCodeMarkdown(rich);
    expect(md).toContain("> Scope: READ | Vars: $READ_TOKEN, example.com | Expect: HTTP 200 (JSON with from, edge[], and beacon[])");
    expect(md.includes("\u2014")).toBe(false);
  });
});
