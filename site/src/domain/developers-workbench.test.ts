import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDevelopersWorkbench, compileDevelopersSim, type DevInvariantId, type DevTopologyId } from "./developers-workbench";

const DIR = dirname(fileURLToPath(import.meta.url)), J = (s: string) => JSON.parse(s);
const sim = (invariant: DevInvariantId, topology: DevTopologyId = "cf_proxied", usagePct = 80) =>
  compileDevelopersSim({ invariant, topology, usagePct });

describe("buildDevelopersWorkbench", () => {
  test("exposes invariants, topologies, usagePresets, defaults", () => {
    const wb = buildDevelopersWorkbench();
    expect(wb.invariants.map((i) => i.id)).toEqual(["auth_scope", "dry_run", "privacy_salt", "cost_fuse"]);
    expect(wb.topologies.map((t) => t.id)).toEqual(["cf_proxied", "external_cors", "agent_cli"]);
    expect(wb.usagePresets).toEqual([40, 80, 96]);
    expect(wb.defaults).toEqual({ invariant: "auth_scope", topology: "cf_proxied", usagePct: 80 });
  });
});

describe("compileDevelopersSim", () => {
  test("auth_scope models api_tokens, 403/429, api_audit_log, SSR dashboard", () => {
    const r = sim("auth_scope"), b = J(r.artifactBody);
    expect([r.isWarn, r.d1Writes, r.modulePath, r.d1Tables, r.statusLabel.includes("403")]).toEqual([true, 1, "src/auth.rs", "api_tokens, api_audit_log", true]);
    for (const s of ["TokenScope::Read | Write | Admin", "dashboard/", "READ_TOKEN"]) expect(r.contractLines).toContain(s);
    expect([b.error, b.rate_limit.status, b.rate_limit.error, b.api_audit_log.route]).toEqual(["insufficient_scope", 429, "rate_limited", "/api/v1/goals"]);
  });

  test("dry_run models NonCanonicalDryRun and 0 D1 writes", () => {
    const r = sim("dry_run", "external_cors", 40), b = J(r.artifactBody);
    expect([r.isWarn, r.d1Writes]).toEqual([false, 0]);
    for (const s of ["CANONICAL_HOST", "skipped-non-canonical"]) expect(r.contractLines).toContain(s);
    expect([b.dry_run, b.route, b.would_record.path, b.headers["x-kokumi-dry-run"], Array.isArray(b.warnings)]).toEqual([true, "/api/hit", "/pricing", "true", true]);
  });

  test("privacy_salt models RAW_IP_OPT_IN=false, 24-hex salt, geo_hits", () => {
    const r = sim("privacy_salt", "agent_cli", 40), b = J(r.artifactBody);
    expect([r.isWarn, r.modulePath, r.d1Tables, r.contractLines.includes("VISITOR_SALT")]).toEqual([false, "src/privacy.rs", "views, geo_hits", true]);
    expect([b.raw_ip_opt_in, b.cookies_set, b.visitor_key.length]).toEqual([false, 0, 24]);
    expect(Object.keys(b.geo_hits).sort()).toEqual(["city", "country", "day", "n", "region"]);
  });

  test("cost_fuse reflects usagePct across ok, near_limit, limit_reached", () => {
    const ok = sim("cost_fuse", "cf_proxied", 40);
    expect([ok.isWarn, ok.d1Writes, ok.statusLabel.includes("ok")]).toEqual([false, 0, true]);
    expect(J(ok.artifactBody)).toMatchObject({ level: "ok", rust_variant: "LimitLevel::Ok", health_exit_code: 0 });
    for (const pct of [75, 80, 94]) {
      const n = sim("cost_fuse", "cf_proxied", pct);
      expect([n.isWarn, n.statusLabel.includes("near_limit")]).toEqual([true, true]);
      expect(J(n.artifactBody)).toMatchObject({ level: "near_limit", rust_variant: "LimitLevel::NearLimit", health_exit_code: 0 });
    }
    for (const pct of [95, 96, 120]) {
      const l = sim("cost_fuse", "cf_proxied", pct);
      expect([l.isWarn, l.statusLabel.includes("limit_reached"), l.statusLabel.includes("exit 5")]).toEqual([true, true, true]);
      expect(J(l.artifactBody)).toMatchObject({ level: "limit_reached", rust_variant: "LimitLevel::LimitReached", health_exit_code: 5 });
    }
  });

  test("setupSnippet and agentPrompt adapt to topology", () => {
    const cf = sim("auth_scope", "cf_proxied"), cors = sim("dry_run", "external_cors"), cli = sim("cost_fuse", "agent_cli", 96);
    for (const s of ["wrangler deploy", "kokumi onboard"]) expect(cf.setupSnippet).toContain(s);
    expect(cf.agentPrompt).toContain("kokumi onboard");
    for (const s of ["/visit.js", "data-endpoint=", "/go/"]) expect(cors.setupSnippet).toContain(s);
    expect(cors.agentPrompt).toContain("/go/");
    for (const s of ["kokumi describe --format skill", "kokumi handover", "/solutions/developers.md"]) {
      expect([cli.setupSnippet.includes(s), cli.agentPrompt.includes(s)]).toEqual([true, true]);
    }
  });
});

describe("budgets", () => {
  test("< 5000 chars, no em dash, no banned tracking class", () => {
    for (const f of ["developers-workbench.ts", "developers-workbench.test.ts"]) {
      const s = readFileSync(join(DIR, f), "utf8");
      expect(s.length, `${f} (${s.length})`).toBeLessThan(5000);
      expect([s.includes("\u2014"), s.includes("uppercase " + "tracking-wide")]).toEqual([false, false]);
      if (f === "developers-workbench.ts") expect(s).not.toContain("node:");
    }
  });
});
