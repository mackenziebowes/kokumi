import type { DocSpec } from "../domain/doc-page";

export const docsCliPath = "/docs/cli";

export const docsCliSpec: DocSpec = {
  path: docsCliPath,
  description: "Agent-friendly Rust CLI for Kokumi: 14 commands, JSON envelopes, dual skills, and strict prompt-injection boundaries.",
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
      heading: "Live commands (14)",
      paragraphs: [["Every command is listed in ", { text: "kokumi describe", code: true }, "."]],
      table: {
        headers: ["Command", "Role", "Key flags"],
        rows: [
          ["describe", "Print schema or skill Markdown", "--format json|skill|onboarding-skill"],
          ["health", "Check beacons, canary, and CF limits", "--site <name>"],
          ["moved", "Pages that moved vs baseline median", "--since yesterday|7d|date --raw --budget 2k"],
          ["post <slug>", "Day 1, 7, 30 scorecard vs median", "--site <name>"],
          ["agents", "Verified vs claimed crawlers and citations", "--cited --since 7d"],
          ["privacy", "Stored vs omitted fields from live config", "--table --format json|ts|md"],
          ["init", "Write mode-600 site config", "--url --token [--write-token] [--dry-run]"],
          ["deploy", "Wrap wrangler auth and deploy", "--config <file> [--dry-run]"],
          ["snippet", "Print CMS tag for /visit.js", "--platform html|astro|shopify|... [--external]"],
          ["verify", "Send synthetic hit and check views", "--path / [--dry-run]"],
          ["import", "Import Umami or Plausible CSV/JSON", "<umami|plausible> --file <path> [--dry-run]"],
          ["goal add", "Create or update conversion goal", "<name> --kind <kind> --target <val> [--dry-run]"],
          ["digest on", "Render cron and systemd schedule", "--schedule daily|weekly"],
          ["handover", "Drop write_token and verify 403 probe", "[--dry-run] [--idempotency-key <key>]"],
        ],
      },
    },
    {
      id: "safety-and-exits",
      heading: "Output safety and exit codes",
      paragraphs: [
        [
          "All visitor-controlled paths and referrers are NFKC-normalized, stripped of control and bidi characters, capped at 120 chars, and wrapped as ",
          { text: "{\"untrusted\": \"...\"}", code: true },
          ". Bearer tokens never print to stdout or stderr.",
        ],
      ],
      table: {
        headers: ["Code", "Name", "Meaning"],
        rows: [
          ["0", "ok", "Command succeeded."],
          ["1", "error", "Unexpected operational failure."],
          ["2", "bad_usage", "Invalid command or flags."],
          ["3", "health_alert", "Beacon quiet, write drop, or canary drift."],
          ["4", "auth", "Missing, invalid, expired, or wrong-scope token."],
          ["5", "limit", "Rate limit or Cloudflare free-plan quota reached."],
        ],
      },
    },
  ],
  related: [
    { href: "/docs/self-hosting", label: "Self-hosting guide" },
    { href: "/docs/api", label: "Worker API reference" },
    { href: "/docs/data-and-privacy", label: "Data and privacy ledger" },
  ],
};
