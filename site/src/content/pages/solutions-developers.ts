import type { PageCopy } from "../../domain/page-copy";
import { cliCommandCount } from "../codex-cli-commands";

export const solutionsDevelopersPage: PageCopy = {
  path: "/solutions/developers",
  lead: `MIT-licensed Rust Worker and 15-table Cloudflare D1 database on your own account, with 14 GET and 3 POST /api/v1 routes, ${cliCommandCount} CLI commands, and server-rendered dashboard/ templates. Every caller is classified at the edge and every contract is inspectable from your terminal.`,
  sections: [
    {
      heading: "Edge Rust, 15 D1 tables, and scoped APIs",
      body: "Collection runs in a Rust Worker on your Cloudflare account and persists edge counts and reader beacons across 15 D1 tables in schema.sql. The self-hosted dashboard/ Worker renders HTML server-side so bearer tokens never enter browser JavaScript.",
      bullets: [
        "14 GET read routes in src/read.rs (/api/v1/counts, campaigns, citations, hits, internal, views, links, components, tools, geo, goals, posts, privacy, health) and 3 POST write routes in src/write.rs (goals, import, campaigns) enforce read/write token scopes.",
        "src/host_guard.rs marks non-canonical hosts (staging or localhost) with x-kokumi-dry-run so preview traffic never pollutes production D1.",
        "src/limits.rs tracks Cloudflare free-plan quotas with 75% NearLimit and 95% LimitReached thresholds plus atomic dropped-write counters.",
        "src/privacy.rs enforces zero cookies, RAW_IP_OPT_IN=false by default, daily UTC rotating SHA-256 salts, and unlinked geo_hits.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi onboard --format human",
      },
    },
    {
      heading: "Built for CLI workflows and AI coding agents",
      body: `Kokumi ships ${cliCommandCount} JSON CLI commands with structured exit codes 0..5, --budget token trimming, and least-privilege handover so assistants can install, verify, and read analytics safely.`,
      bullets: [
        "Print exact command schemas or self-contained read and onboarding skills with kokumi describe.",
        "Preview writes safely with --dry-run and idempotency keys across init, deploy, import, and goal add.",
        "Drop write_token from chmod 600 config and verify HTTP 403 write refusal with kokumi handover.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi describe --format json",
      },
    },
    {
      heading: "Current architecture boundaries",
      body: "Kokumi keeps live, partial, and planned boundaries explicit so you can adopt it without surprises.",
      bullets: [
        "Live: one Rust Worker, one 15-table D1 database, and scoped read/write tokens per site.",
        "Partial: reading duration (visible_ms) and scroll depth (deepest_scroll) are stored on raw views rows without a per-page summary route yet.",
        "Planned: multi-site fleet management, public share-links, native email or Slack digests, one-click deploy, and managed hosted accounts.",
      ],
    },
  ],
};
