import type { FitArtifact, FitGoal, FitLink, FitState } from "./phase2-fit";

const lk = (label: string, href: string): FitLink => ({ label, href });
const DEMO = lk("Demo", "/demo");

const CF_CMD: Record<FitGoal, string> = {
  launch: "kokumi link add x/launch --target /\nkokumi post --day 7\nkokumi campaigns --since 14d --json",
  agent: "kokumi agents --cited",
  privacy: "kokumi privacy --table",
  team: "kokumi moved --json\nkokumi campaigns --json",
};

const BRIEF: Record<FitGoal, string> = {
  launch: "Scorecards, /go/ links, AI split.",
  agent: "Read-only /api/v1/* + CLI.",
  privacy: "Drop banners via one tag.",
  team: "AI citations, /go/ links, scorecards.",
};

const art = (
  badge: string,
  lift: string,
  boundary: string,
  codeLabel: string,
  code: string,
  copyLabel: string,
  actionLink: FitLink,
): FitArtifact => ({
  badge,
  lift,
  boundary,
  codeLabel,
  code,
  copyLabel,
  actionLink,
  secondaryAction: DEMO,
});

export function resolveArtifact(s: FitState): FitArtifact {
  switch (s.host) {
    case "cloudflare":
      return art(
        "Edge + D1",
        "Edge AI + humans, zero bloat.",
        "CF Worker + D1 ($0); MIT crates/kokumi-core ports out.",
        "Run in repo",
        `cargo build --manifest-path cli/Cargo.toml --release\nkokumi onboard && kokumi handover\n${CF_CMD[s.goal]}`,
        "Copy CLI",
        s.goal === "agent" ? lk("CLI docs", "/docs/cli") : lk("Quickstart", "/docs/quickstart"),
      );
    case "other":
      return art(
        "Tag + CF collector",
        "~2 KB gzipped tag drops cookie banners.",
        "CORS visit.js tracks views, goals, and scrubs cookie-free ?_k= tokens from /go/<channel>/<slug> links. Use CF Edge for non-JS AI crawlers; MIT crates/kokumi-core ports out.",
        "Tag + collector",
        '<script defer src="https://k.example.com/visit.js" data-endpoint="https://k.example.com"></script>\n# CF collector + first-party /go/<channel>/<slug> redirects via kokumi onboard (or crates/kokumi-core)\n# Mint links: kokumi link add x/launch --target https://yoursite.com/ (visit.js scrubs ?_k= cookielessly)',
        "Copy tag",
        s.goal === "privacy" ? lk("Salt spec", "/docs/data-and-privacy") : lk("Self-hosting", "/docs/self-hosting"),
      );
    case "no_deploy":
      return art(
        "Self-hosted today",
        "4-line brief + waitlist vote.",
        "Self-hosted today; no cloud yet. Send brief or vote.",
        "4-line brief",
        `Tool: Kokumi (MIT Rust Worker+D1, $0 + 95% bill cap).\nGoal: ${BRIEF[s.goal]}\nLinks: kokumi link add x/launch --target / (/go/<channel>/<slug>) + kokumi handover.\nDocs: https://kokumi.mackenziebowes.com/docs/quickstart | /demo`,
        "Copy brief",
        lk("Waitlist", "/waitlist"),
      );
    default:
      throw new Error(`Unhandled site host: ${String(s.host)}`);
  }
}
