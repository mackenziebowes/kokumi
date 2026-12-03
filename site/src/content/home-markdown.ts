import { heroVariants, home, proofVariants, shown, wayfinding } from "./home";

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
    `## ${wayfinding.title}`,
    "",
    wayfinding.body,
    "",
  ];

  for (const lane of wayfinding.lanes) {
    lines.push(`### ${lane.role}`, "", lane.summary, "");
    for (const door of lane.doors) {
      lines.push(`- [${door.label}](${door.href}): ${door.detail}`);
    }
    lines.push("");
  }

  lines.push(
    `## ${home.sovereignTitle}`,
    "",
    home.oss,
    "",
    ...home.steps.map((step, index) => `- 0${index + 1} ${step.title}: ${step.body}`),
  );

  return lines.join("\n");
}
