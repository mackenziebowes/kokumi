export type FitGoal = "launch" | "agent" | "privacy" | "team";
export type SiteHost = "cloudflare" | "other" | "no_deploy";
export interface FitState { readonly goal: FitGoal; readonly host: SiteHost; }
export type FitEvent =
  | { readonly type: "select_goal"; readonly goal: FitGoal }
  | { readonly type: "select_host"; readonly host: SiteHost }
  | { readonly type: "from_thread"; readonly thread: string | null };
export interface FitLink { readonly label: string; readonly href: string; }
export interface FitGoalSpec {
  readonly id: FitGoal; readonly label: string; readonly question: string; readonly outcome: string;
  readonly defaultHost: SiteHost; readonly defaultLens: "human" | "agent";
  readonly primaryLink: FitLink; readonly secondaryLink: FitLink;
}
export interface FitArtifact {
  readonly badge: string; readonly lift: string; readonly boundary: string;
  readonly codeLabel: string; readonly code: string; readonly copyLabel: string;
  readonly actionLink: FitLink; readonly secondaryAction?: FitLink;
}

export const INITIAL_FIT_STATE: FitState = { goal: "launch", host: "cloudflare" };
export const SITE_HOSTS: readonly { readonly id: SiteHost; readonly label: string }[] = [
  { id: "cloudflare", label: "Cloudflare" }, { id: "other", label: "Any other host" }, { id: "no_deploy", label: "I don't deploy" },
];

type S = string;
const lk = (label: S, href: S): FitLink => ({ label, href });
const g = (
  id: FitGoal, label: S, question: S, outcome: S, defaultHost: SiteHost,
  defaultLens: "human" | "agent", pL: S, pH: S, sL: S, sH: S,
): FitGoalSpec => ({ id, label, question, outcome, defaultHost, defaultLens, primaryLink: lk(pL, pH), secondaryLink: lk(sL, sH) });

export const FIT_GOALS: readonly FitGoalSpec[] = [
  g("launch", "Score a launch", "Did that post move anything?", "Scorecards, /go/ links, AI split.", "cloudflare", "human", "Scorecards", "/demo", "AI traffic", "/features/ai-traffic"),
  g("agent", "Wire an agent", "Can my agent read live traffic?", "Read-only /api/v1/* + CLI locks.", "cloudflare", "agent", "CLI docs", "/docs/cli", "Read API", "/features/api"),
  g("privacy", "Drop cookie banners", "Drop banners without losing clarity?", "Zero popups; daily UTC salt.", "other", "human", "Privacy", "/features/privacy", "Salt spec", "/docs/data-and-privacy"),
  g("team", "Pitch engineering", "Track AI search and pitch eng?", "4-line brief or /waitlist vote.", "no_deploy", "human", "Waitlist", "/waitlist", "Live demo", "/demo"),
];

const find = (k: S | null) => FIT_GOALS.find((x) => x.id === k);
export const goalSpec = (id: FitGoal): FitGoalSpec => find(id) ?? FIT_GOALS[0];
export const goalFromThread = (t: S | null): FitGoal => find(t)?.id ?? "launch";
export function reduceFit(s: FitState, e: FitEvent): FitState {
  if (e.type === "select_host") return { goal: s.goal, host: e.host };
  const goal = e.type === "from_thread" ? goalFromThread(e.thread) : e.goal;
  return { goal, host: goalSpec(goal).defaultHost };
}

const META: Record<FitGoal, readonly [S, S]> = {
  launch: ["kokumi post --day 7", "Scorecards, /go/ links, AI split."],
  agent: ["kokumi agents --cited", "Read-only /api/v1/* + CLI."],
  privacy: ["kokumi privacy --table", "Drop banners via one tag."],
  team: ["kokumi moved --json", "AI citations, /go/ links, scorecards."],
};
const DEMO = lk("Demo", "/demo");
const a = (badge: S, lift: S, boundary: S, codeLabel: S, code: S, copyLabel: S, actionLink: FitLink): FitArtifact =>
  ({ badge, lift, boundary, codeLabel, code, copyLabel, actionLink, secondaryAction: DEMO });

export function resolveArtifact(s: FitState): FitArtifact {
  const [cmd, brief] = META[s.goal];
  if (s.host === "cloudflare") {
    return a("Edge + D1", "Edge AI + humans, zero bloat.",
      "CF Worker + D1 ($0); MIT crates/kokumi-core ports out.", "Run in repo",
      `cargo build --manifest-path cli/Cargo.toml --release\nkokumi onboard && kokumi handover\n${cmd}`, "Copy CLI",
      s.goal === "agent" ? lk("CLI docs", "/docs/cli") : lk("Quickstart", "/docs/quickstart"));
  }
  if (s.host === "other") {
    return a("Tag + CF collector", "~2 KB gzipped tag drops cookie banners.",
      "CORS visit.js tracks human views, dwell, and goals. Use CF Edge for non-JS AI crawlers; MIT crates/kokumi-core ports out.", "Tag + collector",
      '<script defer src="https://k.example.com/visit.js" data-endpoint="https://k.example.com"></script>\n# CF collector via kokumi onboard (or crates/kokumi-core)',
      "Copy tag", s.goal === "privacy" ? lk("Salt spec", "/docs/data-and-privacy") : lk("Self-hosting", "/docs/self-hosting"));
  }
  return a("Self-hosted today", "4-line brief + waitlist vote.",
    "Self-hosted today; no cloud yet. Send brief or vote.", "4-line brief",
    `Tool: Kokumi (MIT Rust Worker+D1, $0 + 95% bill cap).\nGoal: ${brief}\nSafe: kokumi onboard && kokumi handover (read-only key).\nDocs: https://kokumi.dev/docs/quickstart | /demo`,
    "Copy brief", lk("Waitlist", "/waitlist"));
}
