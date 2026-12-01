import {
  auditCards,
  boundaryNote,
  codexJumps,
  docsHubLead,
  machineLinks,
  onboardingSkillCommand,
  onboardingTrack,
  triageCards,
} from "./docs-hub";

const pad = (n: number) => String(n).padStart(2, "0");

export function docsHubMarkdown(): string {
  return [
    "# Docs",
    "",
    docsHubLead,
    "",
    "## Start from your situation",
    "",
    boundaryNote,
    "",
    ...triageCards.map((c) => `- **${c.title}** (${c.href}.md): ${c.constraint} ${c.gets}`),
    "",
    "## Onboarding track",
    "",
    ...onboardingTrack.map((s) => `${pad(s.step)}. [${s.title}](${s.href}.md): ${s.summary} Done gate: \`${s.doneGate}\``),
    "",
    "## Audit and source",
    "",
    ...auditCards.map((c) => `- [${c.title}](${c.kind === "privacy" ? `${c.href}.md` : c.href}): ${c.facts.join("; ")}`),
    "",
    "## Reference jumps",
    "",
    ...codexJumps.map((j) => `- [${j.label}](${j.href})`),
    "",
    "## Machine index",
    "",
    ...machineLinks.map((l) => `- ${l}`),
    "",
    `Agents: run \`${onboardingSkillCommand}\` to load the onboarding skill.`,
    "",
  ].join("\n");
}
