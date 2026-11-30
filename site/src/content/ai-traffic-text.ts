import { aiTrafficLead, aiTrafficSections, type Run } from "./ai-traffic";
import { aiTrafficFaq, aiTrafficLinks, sampleIntro, sampleNote, sampleRows } from "./ai-traffic-more";

function textRuns(runs: Run[]): string {
  return runs.map((run) => (typeof run === "string" ? run : run.text)).join("");
}

function mdRuns(runs: Run[]): string {
  return runs.map((run) => (typeof run === "string" ? run : `[${run.text}](${run.href})`)).join("");
}

export function aiTrafficText(): string {
  const parts = [textRuns(aiTrafficLead)];
  for (const section of aiTrafficSections) {
    parts.push(section.heading);
    for (const paragraph of section.paragraphs) parts.push(textRuns(paragraph));
  }
  parts.push("One site, 14 days", textRuns(sampleIntro));
  for (const row of sampleRows) parts.push(`${row.label} ${row.value}`);
  parts.push(textRuns(sampleNote));
  for (const item of aiTrafficFaq) parts.push(item.q, textRuns(item.a));
  for (const link of aiTrafficLinks) parts.push(link.text);
  return parts.join("\n");
}

export function aiTrafficMarkdown(): string {
  const lines = [textRuns(aiTrafficLead), ""];
  for (const section of aiTrafficSections) {
    lines.push(`## ${section.heading}`, "");
    for (const paragraph of section.paragraphs) lines.push(mdRuns(paragraph), "");
  }
  lines.push("## One site, 14 days", "", mdRuns(sampleIntro), "");
  for (const row of sampleRows) lines.push(`- ${row.label}: ${row.value}`);
  lines.push("", mdRuns(sampleNote), "", "## Questions", "");
  for (const item of aiTrafficFaq) lines.push(`### ${item.q}`, "", mdRuns(item.a), "");
  lines.push("## Related", "");
  for (const link of aiTrafficLinks) lines.push(`- [${link.text}](${link.href})`);
  return `${lines.join("\n").trim()}\n`;
}
