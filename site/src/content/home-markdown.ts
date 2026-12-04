import { FIT_GOALS, SITE_HOSTS, resolveArtifact, type SiteHost } from "../domain/phase2-fit";
import { AGENT_HANDOFF_PROMPT } from "../domain/sovereign-limits";
import { heroVariants, home, proofVariants, shown } from "./home";

const HOST_SAMPLE_GOAL: Record<SiteHost, "launch" | "privacy" | "team"> = {
  cloudflare: "launch",
  other: "privacy",
  no_deploy: "team",
};

export function homeMarkdown(): string {
  const hero = heroVariants[shown.hero];
  const proof = proofVariants[shown.proof];
  const lines: string[] = [
    `# ${hero.title}`,
    "",
    hero.frame,
    "",
    `## ${proof.title}`,
    "",
    proof.body,
    "",
    ...proof.points.map((point) => `- ${point}`),
    "",
    "### Goals",
    "",
    ...FIT_GOALS.map(
      (g) =>
        `- **${g.label}**: ${g.question} ${g.outcome} ([${g.primaryLink.label}](${g.primaryLink.href}) | [${g.secondaryLink.label}](${g.secondaryLink.href}))`,
    ),
    "",
    "### Hosts",
    "",
    ...SITE_HOSTS.flatMap((h) => {
      const a = resolveArtifact({ goal: HOST_SAMPLE_GOAL[h.id], host: h.id });
      const links = a.secondaryAction
        ? `[${a.actionLink.label}](${a.actionLink.href}) | [${a.secondaryAction.label}](${a.secondaryAction.href})`
        : `[${a.actionLink.label}](${a.actionLink.href})`;
      return [
        `- **${h.label}** (${a.badge}): ${a.boundary} (${links})`,
        "",
        "```",
        a.code,
        "```",
        "",
      ];
    }),
    "",
    `## ${home.privacyTitle}`,
    "",
    home.privacyBody,
    "",
    ...home.privacy.map((fact) => `- ${fact}`),
    "",
    `## ${home.horizonTitle}`,
    "",
    home.horizonBody,
    "",
    `## ${home.sovereignTitle}`,
    "",
    home.oss,
    "",
    ...home.steps.map((step, index) => `- 0${index + 1} ${step.title}: ${step.body}`),
    "",
    "### Agent Prompt",
    "",
    "```",
    AGENT_HANDOFF_PROMPT,
    "```",
  ];

  return lines.join("\n");
}
