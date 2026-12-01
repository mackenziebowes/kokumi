import { site } from "./site";

export const docsHubPath = "/docs";

export const docsHubLead =
  "Self-host for $0: a Cloudflare Worker + D1 analytics, a scoped CLI, and machine-readable twins.";

export const docsHubAction = { href: "/docs/quickstart", label: "Start quickstart" } as const;

export type TriageCard = {
  kind: "route";
  id: "external-cms" | "cf-worker" | "privacy-audit" | "terminal-agent";
  title: string;
  constraint: string;
  gets: string;
  href: string;
};

// Copy is hand-written for now; see notes/site-copy-dry-refactor.md.
export const triageCards: readonly TriageCard[] = [
  {
    kind: "route",
    id: "external-cms",
    title: "External CMS",
    constraint: "Your site is not proxied by Cloudflare. You paste visit.js (CORS).",
    gets: "Human engagement and goals only. No edge AI bot verification without the Cloudflare proxy.",
    href: "/docs/quickstart",
  },
  {
    kind: "route",
    id: "cf-worker",
    title: "Cloudflare Worker + D1",
    constraint: "Your site runs behind a Cloudflare-proxied Worker.",
    gets: "Full IP-verified AI crawlers, .md twin counts, and beacons.",
    href: "/docs/self-hosting",
  },
  {
    kind: "route",
    id: "privacy-audit",
    title: "Privacy or legal audit",
    constraint: "You need to prove what is stored.",
    gets: "RAW_IP_OPT_IN=false, the schema, and zero-cookie proof.",
    href: "/docs/data-and-privacy",
  },
  {
    kind: "route",
    id: "terminal-agent",
    title: "Terminal or agent setup",
    constraint: "You drive Kokumi from a shell or an agent.",
    gets: "15 CLI commands, {\"untrusted\": \"...\"} envelopes, and the 403 handover gate.",
    href: "/docs/cli",
  },
];

export type OnboardingStep = {
  kind: "quest";
  step: 1 | 2 | 3 | 4;
  title: string;
  href: string;
  summary: string;
  doneGate: string;
};

export const onboardingTrack: readonly OnboardingStep[] = [
  { kind: "quest", step: 1, title: "Quickstart", href: "/docs/quickstart", summary: "Paste one script tag. It records the view, the dwell, and the scroll.", doneGate: "kokumi verify --path /" },
  { kind: "quest", step: 2, title: "Self-hosting", href: "/docs/self-hosting", summary: "Create D1, set two secrets, and deploy the Worker.", doneGate: "kokumi health" },
  { kind: "quest", step: 3, title: "API reference", href: "/docs/api", summary: "Read counts with a scoped Bearer token. Writes are idempotent.", doneGate: "GET /api/v1/counts -> 200" },
  { kind: "quest", step: 4, title: "CLI and agent skills", href: "/docs/cli", summary: "JSON envelopes, two agent skills, and a handover exit.", doneGate: "kokumi describe --format onboarding-skill" },
];

export type AuditCard =
  | { kind: "privacy"; title: string; href: string; facts: readonly string[] }
  | { kind: "source"; title: string; href: string; facts: readonly string[] };

export const auditCards: readonly AuditCard[] = [
  {
    kind: "privacy",
    title: "Data and privacy",
    href: "/docs/data-and-privacy",
    facts: ["RAW_IP_OPT_IN=false by default", "24-hex visitor keys from a daily UTC SHA-256 salt", "geo_hits rows are not linked to visitors"],
  },
  {
    kind: "source",
    title: "Repository README",
    href: `${site.githubUrl}#readme`,
    facts: ["Read the Worker, CLI, and site source", "Open an issue or a pull request"],
  },
];

export type CodexJump = { kind: "hash"; href: string; label: string };

export const codexJumps: readonly CodexJump[] = [
  { kind: "hash", href: "/docs/cli#cmd-health", label: "Beacon & canary snapshot" },
  { kind: "hash", href: "/docs/cli#exit-3", label: "health_alert: silent beacon" },
  { kind: "hash", href: "/docs/cli#exit-4", label: "auth: token / 403 scope" },
  { kind: "hash", href: "/docs/api#api-counts", label: "GET /api/v1/counts rollups" },
  { kind: "hash", href: "/docs/api#status-409", label: "Idempotency-Key conflict" },
];

export const machineLinks: readonly string[] = [
  "/llms.txt",
  "/docs.md",
  "/docs/quickstart.md",
  "/docs/self-hosting.md",
  "/docs/api.md",
  "/docs/cli.md",
  "/docs/data-and-privacy.md",
];

export const onboardingSkillCommand = "kokumi describe --format onboarding-skill";

export const boundaryNote =
  "Two tiers. A Cloudflare-proxied Worker gets edge AI verification, .md counting, and beacons. An external CMS using visit.js over CORS gets human engagement and goals only.";

export { docsHubMarkdown } from "./docs-hub-text";
