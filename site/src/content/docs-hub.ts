import { cliCommandCount } from "./codex-cli-commands";
import { docsMachineTwins, docsQuestEntries, privacyInvariants, type MachineTwinPath } from "./docs-facts";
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
    gets: `${privacyInvariants.rawIpOptIn.defaultClause}, the schema, and zero-cookie proof.`,
    href: "/docs/data-and-privacy",
  },
  {
    kind: "route",
    id: "terminal-agent",
    title: "Terminal or agent setup",
    constraint: "You drive Kokumi from a shell or an agent.",
    gets: `${cliCommandCount} CLI commands, {"untrusted": "..."} envelopes, and the 403 handover gate.`,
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

export const onboardingTrack: readonly OnboardingStep[] = docsQuestEntries.map((entry) => ({
  kind: entry.kind,
  step: entry.step,
  title: entry.title,
  href: entry.path,
  summary: entry.summary,
  doneGate: entry.doneGate.command,
}));

export type AuditCard =
  | { kind: "privacy"; title: string; href: string; facts: readonly string[] }
  | { kind: "source"; title: string; href: string; facts: readonly string[] };

export const auditCards: readonly AuditCard[] = [
  {
    kind: "privacy",
    title: "Data and privacy",
    href: "/docs/data-and-privacy",
    facts: [
      privacyInvariants.rawIpOptIn.fact,
      privacyInvariants.dailySalt.fact,
      privacyInvariants.unlinkedGeo.fact,
    ],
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

export const machineLinks: readonly MachineTwinPath[] = docsMachineTwins;

export { onboardingSkillCommand } from "./docs-facts";

export const boundaryNote =
  "Two tiers. A Cloudflare-proxied Worker gets edge AI verification, .md counting, and beacons. An external CMS using visit.js over CORS gets human engagement and goals only.";

export { docsHubMarkdown } from "./docs-hub-text";
