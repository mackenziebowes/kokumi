import { describe, expect, test } from "bun:test";
import {
  compileDispatchEnvelope,
  dispatchPresets,
  estimateTokens,
  initialDispatch,
  reduceDispatch,
} from "./docs-dispatch";

const origin = "https://kokumi.dev/";

describe("reduceDispatch", () => {
  test("pick_preset switches preset and resets copy", () => {
    const s = reduceDispatch({ ...initialDispatch(), copy: "copied" }, { type: "pick_preset", preset: "rust-cli" });
    expect(s).toEqual({ preset: "rust-cli", have: [], copy: "idle" });
  });

  test("toggle_have adds in canonical order and removes", () => {
    let s = reduceDispatch(initialDispatch(), { type: "toggle_have", have: "tokens-set" });
    s = reduceDispatch(s, { type: "toggle_have", have: "wrangler-auth" });
    expect(s.have).toEqual(["wrangler-auth", "tokens-set"]);
    s = reduceDispatch(s, { type: "toggle_have", have: "wrangler-auth" });
    expect(s.have).toEqual(["tokens-set"]);
  });

  test("copy transitions", () => {
    const ok = reduceDispatch(initialDispatch(), { type: "copy_ok" });
    expect(ok.copy).toBe("copied");
    const failed = reduceDispatch(ok, { type: "copy_failed" });
    expect(failed.copy).toBe("failed");
    expect(reduceDispatch(failed, { type: "copy_reset" }).copy).toBe("idle");
    expect(reduceDispatch(ok, { type: "toggle_have", have: "d1-ready" }).copy).toBe("idle");
  });
});

describe("compileDispatchEnvelope", () => {
  test("filters .md twins by preset", () => {
    const cms = compileDispatchEnvelope({ preset: "external-cms", have: [] }, origin);
    expect(cms).toContain("https://kokumi.dev/docs/quickstart.md");
    expect(cms).not.toContain("/docs/self-hosting.md");
    expect(cms).toContain("human engagement and goals only");
    const audit = compileDispatchEnvelope({ preset: "privacy-audit", have: [] }, origin);
    expect(audit).toContain("/docs/data-and-privacy.md");
    expect(audit).not.toContain("/docs/cli.md");
  });

  test("carries every safety rule and skips", () => {
    const env = compileDispatchEnvelope({ preset: "cf-worker", have: ["d1-ready"] }, origin);
    for (const s of ["kokumi describe --format onboarding-skill", "--dry-run", "Exit 5", '{"untrusted": "..."}', "403 handover", "skip wrangler d1 create"]) {
      expect(env).toContain(s);
    }
  });

  test("zero em dashes and zero meridian for all presets", () => {
    for (const preset of dispatchPresets) {
      const env = compileDispatchEnvelope({ preset, have: ["wrangler-auth", "d1-ready", "tokens-set"] }, origin);
      expect(env).not.toContain(String.fromCharCode(8212));
      expect(env.toLowerCase()).not.toContain("meridian");
      expect(estimateTokens(env)).toBe(Math.ceil(env.length / 4));
    }
  });

  test("wires /go/ campaign links by preset", () => {
    for (const preset of ["cf-worker", "rust-cli", "privacy-audit"] as const) {
      const env = compileDispatchEnvelope({ preset, have: [] }, origin);
      expect(env).toContain("/go/<channel>/<slug>");
      expect(env).toContain("kokumi link add x/launch --target /");
      expect(env).toContain("kokumi campaigns --json");
      expect(env).toContain("kokumi handover");
    }
    const cms = compileDispatchEnvelope({ preset: "external-cms", have: [] }, origin);
    expect(cms).toContain("/go/<channel>/<slug>");
    expect(cms).toContain("?_k=<channel>/<slug>");
    expect(cms).toContain("history.replaceState");
    expect(cms).toContain("zero cookies");
  });

  test("is deterministic", () => {
    const s = { preset: "rust-cli" as const, have: [] };
    expect(compileDispatchEnvelope(s, origin)).toBe(compileDispatchEnvelope(s, origin));
  });
});
