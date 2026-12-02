import type { DocPath, DoneGate } from "../domain/doc-loadout";

export const llmsIndexPath = "/llms.txt" as const;
export const docsHubTwinPath = "/docs.md" as const;
export const onboardingSkillCommand = "kokumi describe --format onboarding-skill" as const;

export type QuestDocPath = Exclude<DocPath, "/docs/data-and-privacy">;

export type DocsRegistryEntry =
  | {
      kind: "quest";
      step: 1 | 2 | 3 | 4;
      path: QuestDocPath;
      markdownPath: `${QuestDocPath}.md`;
      title: string;
      summary: string;
      doneGate: DoneGate;
    }
  | {
      kind: "codex";
      path: "/docs/data-and-privacy";
      markdownPath: "/docs/data-and-privacy.md";
      title: string;
      summary: string;
      doneGate: DoneGate;
    };

/** Append `.md` to a canonical docs route path to produce its machine twin path. */
export function docTwinPath<P extends DocPath>(path: P): `${P}.md` {
  return `${path}.md`;
}

export const docsRegistry: readonly DocsRegistryEntry[] = [
  {
    kind: "quest",
    step: 1,
    path: "/docs/quickstart",
    markdownPath: docTwinPath("/docs/quickstart"),
    title: "Quickstart",
    summary: "Embed /visit.js to record views, dwell time, scroll depth, and optional page metadata.",
    doneGate: { command: "kokumi verify --path /", expect: "HTTP 204 and +1 view row" },
  },
  {
    kind: "quest",
    step: 2,
    path: "/docs/self-hosting",
    markdownPath: docTwinPath("/docs/self-hosting"),
    title: "Self-hosting",
    summary: "Provision D1, set READ_TOKEN and VISITOR_SALT, and deploy the Cloudflare Worker.",
    doneGate: { command: "kokumi health", expect: "exit 0 and CF free-plan headroom" },
  },
  {
    kind: "quest",
    step: 3,
    path: "/docs/api",
    markdownPath: docTwinPath("/docs/api"),
    title: "API reference",
    summary: "Read counts with a scoped Bearer token and submit idempotent writes.",
    doneGate: {
      command: "curl -sS -H \"Authorization: Bearer $READ_TOKEN\" https://example.com/api/v1/health",
      expect: "HTTP 200 ok:true",
    },
  },
  {
    kind: "quest",
    step: 4,
    path: "/docs/cli",
    markdownPath: docTwinPath("/docs/cli"),
    title: "CLI and agent skills",
    summary: "JSON envelopes, read and onboarding skills, and the 403 handover exit.",
    doneGate: { command: "./cli/target/release/kokumi health", expect: "exit 0 and JSON ok envelope" },
  },
  {
    kind: "codex",
    path: "/docs/data-and-privacy",
    markdownPath: docTwinPath("/docs/data-and-privacy"),
    title: "Data and privacy",
    summary: "Rotating daily salt, unlinked geo totals, zero cookies, and zero raw IPs by default.",
    doneGate: { command: "kokumi privacy --table --format md", expect: "exit 0 and live privacy table" },
  },
];

export const docsRegistryByPath: Record<DocPath, DocsRegistryEntry> = Object.fromEntries(
  docsRegistry.map((entry) => [entry.path, entry]),
) as Record<DocPath, DocsRegistryEntry>;

export type DocsQuestEntry = Extract<DocsRegistryEntry, { kind: "quest" }>;

export const docsQuestEntries: readonly DocsQuestEntry[] = docsRegistry.filter(
  (entry): entry is DocsQuestEntry => entry.kind === "quest",
);

export const docsQuestTwins = docsQuestEntries.map((entry) => entry.markdownPath);

export const docsMachineTwins = [
  llmsIndexPath,
  docsHubTwinPath,
  ...docsRegistry.map((d) => d.markdownPath),
] as const;

export type MachineTwinPath = (typeof docsMachineTwins)[number];

const rawIpEnvVar = "RAW_IP_OPT_IN" as const;
const rawIpDefault = false as const;
const rawIpDefaultClause = `${rawIpEnvVar}=${rawIpDefault}` as const;
const dailySaltBytes = 12 as const;
const dailySaltHexChars = 24 as const;
const geoTable = "geo_hits" as const;
const viewsTable = "views" as const;

export const privacyInvariants = {
  rawIpOptIn: {
    envVar: rawIpEnvVar,
    defaultValue: rawIpDefault,
    defaultClause: rawIpDefaultClause,
    fact: `${rawIpDefaultClause} by default`,
    guardrail: `Verify ${rawIpEnvVar} stays ${rawIpDefault} unless explicitly intended.`,
  },
  dailySalt: {
    formula: "SHA-256(VISITOR_SALT || day || ip || ua)",
    bytes: dailySaltBytes,
    hexChars: dailySaltHexChars,
    fact: `${dailySaltHexChars}-hex visitor keys from a daily UTC SHA-256 salt`,
  },
  unlinkedGeo: {
    table: geoTable,
    columns: `${geoTable} (day, country, region, city, n)`,
    linkedTable: viewsTable,
    fact: `${geoTable} rows are not linked to visitors`,
    guardrail: `Keep ${geoTable} unlinked from individual ${viewsTable} rows.`,
  },
} as const;
