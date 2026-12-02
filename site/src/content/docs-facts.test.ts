import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { docMarkdown } from "../domain/doc-page";
import { cliCommandCount, cliCommandsCodex } from "./codex-cli-commands";
import {
  docsMachineTwins,
  docsQuestEntries,
  docsQuestTwins,
  docsRegistry,
  docsRegistryByPath,
  privacyInvariants,
} from "./docs-facts";
import { auditCards, machineLinks, onboardingTrack, triageCards } from "./docs-hub";
import { docsLoadouts } from "./docs-loadouts";
import { docsPrivacySpec } from "./docs-privacy";
import { docNodes } from "./docs-quest-data";
import { solutionsPage } from "./pages/solutions";
import { solutionsDevelopersPage } from "./pages/solutions-developers";

const root = join(import.meta.dir, "../../..");
const read = (rel: string) => readFileSync(join(root, rel), "utf8");
const rustCmds = (rel: string) => [...read(rel).matchAll(/\bcmd\("([^"]+)"/g)].map((m) => m[1]!);

describe("docs-facts canonical single source of truth", () => {
  test("CLI codex entries match Rust registry 1:1 with count 16", () => {
    const rust = [
      ...rustCmds("cli/src/domain/registry.rs"),
      ...rustCmds("cli/src/domain/registry_read.rs"),
      ...rustCmds("cli/src/domain/registry_onboard.rs"),
    ];
    const codex = cliCommandsCodex.entries.map((e) =>
      e.symbol.replace(/^kokumi\s+/, "").replace(/\s+<[^>]+>$/, ""),
    );

    expect(rust.length).toBe(16);
    expect(cliCommandCount).toBe(rust.length);
    expect(cliCommandsCodex.entries.length).toBe(rust.length);
    expect(cliCommandsCodex.heading).toBe(`Live commands (${rust.length})`);
    expect(new Set(codex)).toEqual(new Set(rust));

    const label = `${cliCommandCount} CLI commands`;
    expect(triageCards.find((c) => c.id === "terminal-agent")?.gets).toContain(label);
    expect(solutionsDevelopersPage.lead).toContain(label);
    expect(solutionsPage.sections[0]?.bullets?.join(" ")).toContain(label);
  });

  test("every MachineTwinPath resolves to an existing route handler in site/src/pages", () => {
    const pages = join(root, "site/src/pages");
    expect(machineLinks).toEqual(docsMachineTwins);
    expect(docsMachineTwins.length).toBe(7);
    for (const twin of docsMachineTwins) {
      const file = join(pages, `${twin.slice(1)}.ts`);
      expect(existsSync(file), `missing route handler ${file}`).toBe(true);
    }
  });

  test("onboardingTrack, docNodes, and docsLoadouts stay consistent with docsRegistry", () => {
    expect(onboardingTrack.length).toBe(docsQuestEntries.length);
    expect(docsQuestTwins).toEqual(docsQuestEntries.map((e) => e.markdownPath));

    for (const [i, e] of docsQuestEntries.entries()) {
      expect(onboardingTrack[i]).toEqual({
        kind: "quest",
        step: e.step,
        title: e.title,
        href: e.path,
        summary: e.summary,
        doneGate: e.doneGate.command,
      });
    }

    expect(docNodes.length).toBe(docsRegistry.length);
    for (const [i, e] of docsRegistry.entries()) {
      const n = docNodes[i]!;
      expect([n.kind, n.path, n.title, n.summary, n.markdownPath]).toEqual([
        e.kind,
        e.path,
        e.title,
        e.summary,
        e.markdownPath,
      ]);
      if (e.kind === "quest" && n.kind === "quest") expect(n.step).toBe(e.step);
      expect(docsLoadouts[e.path].doneGate).toEqual(docsRegistryByPath[e.path].doneGate);
    }
  });

  test("privacyInvariants align with src/privacy.rs and propagate to hub, loadouts, and docs", () => {
    const rs = read("src/privacy.rs");
    const { rawIpOptIn: raw, dailySalt: salt, unlinkedGeo: geo } = privacyInvariants;

    for (const s of [
      `env\n        .var("${raw.envVar}")`,
      `.unwrap_or(${raw.defaultValue})`,
      `${salt.hexChars}-hex-char`,
      `.take(${salt.bytes})`,
      `CREATE TABLE IF NOT EXISTS ${geo.table}`,
    ]) {
      expect(rs).toContain(s);
    }

    expect(auditCards.find((c) => c.kind === "privacy")?.facts).toEqual([raw.fact, salt.fact, geo.fact]);
    expect(triageCards.find((c) => c.id === "privacy-audit")?.gets).toContain(raw.defaultClause);
    expect(docsLoadouts["/docs/data-and-privacy"].guardrails).toEqual([raw.guardrail, geo.guardrail]);

    const md = docMarkdown(docsPrivacySpec);
    for (const s of [salt.formula, `${salt.bytes} bytes`, `${salt.hexChars} hex`, geo.columns, raw.envVar]) {
      expect(md).toContain(s);
    }
  });
});
