import type { DocSpec } from "../domain/doc-page";
import { cliCommandCount, cliCommandsCodex } from "./codex-cli-commands";
import { cliExitsCodex } from "./codex-cli-exits";

export const docsCliPath = "/docs/cli";

export const docsCliSpec: DocSpec = {
  path: docsCliPath,
  description: `Agent-friendly Rust CLI for Kokumi: ${cliCommandCount} commands, JSON envelopes, dual skills, and strict prompt-injection boundaries.`,
  lead: [
    "The ",
    { text: "kokumi", code: true },
    " binary outputs strict JSON envelopes on stdout, isolates visitor-written strings behind an untrusted marker, and generates its own ",
    { text: "read", code: true },
    " and ",
    { text: "onboarding", code: true },
    " skills.",
  ],
  sections: [
    {
      id: "first-time-token",
      heading: "First-timer setup and READ_TOKEN generation",
      paragraphs: [
        [
          "Kokumi tokens are bearer secrets stored on your Worker, not Cloudflare API keys. Generate one with ",
          { text: "openssl rand -hex 32", code: true },
          ", save it to your Worker secret, and initialize a chmod 600 CLI config.",
        ],
      ],
      code: {
        lang: "sh",
        scope: { kind: "mutate", reversible: true },
        placeholders: ["<READ_TOKEN>", "https://example.com"],
        expectedSignal: { code: "exit 0", proof: "health.status ok and CF limits snapshot" },
        content: [
          "cargo build --manifest-path cli/Cargo.toml --release",
          "openssl rand -hex 32",
          "wrangler secret put READ_TOKEN",
          "./cli/target/release/kokumi init --site main --url https://example.com --token \"<READ_TOKEN>\"",
          "./cli/target/release/kokumi health",
        ].join("\n"),
      },
    },
    {
      id: "dual-skills",
      heading: "Self-describing registry and dual skills",
      paragraphs: [
        [
          "Run ",
          { text: "kokumi describe --format skill", code: true },
          " to give a daily heartbeat assistant read-only instructions, or ",
          { text: "kokumi describe --format onboarding-skill", code: true },
          " for guided setup ending in ",
          { text: "handover", code: true },
          " (which drops any write token and verifies HTTP 403 least-privilege).",
        ],
      ],
    },
    {
      id: "commands",
      heading: cliCommandsCodex.heading,
      paragraphs: [],
      codex: cliCommandsCodex,
    },
    {
      id: "safety-and-exits",
      heading: cliExitsCodex.heading,
      paragraphs: [],
      codex: cliExitsCodex,
    },
  ],
  related: [
    { href: "/docs/self-hosting", label: "Self-hosting guide" },
    { href: "/docs/api", label: "Worker API reference" },
    { href: "/docs/data-and-privacy", label: "Data and privacy ledger" },
  ],
};
