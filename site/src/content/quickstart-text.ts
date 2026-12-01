import { docCodeMarkdown } from "../domain/doc-code";
import { quickstartLead, quickstartSections, scriptSection, type CopySection, type Run } from "./quickstart";

function textRuns(runs: Run[]): string {
  return runs.map((run) => (typeof run === "string" ? run : run.text)).join("");
}

function mdRuns(runs: Run[]): string {
  return runs.map((run) => {
    if (typeof run === "string") return run;
    if (run.href) return `[${run.text}](${run.href})`;
    return run.code ? `\`${run.text}\`` : run.text;
  }).join("");
}

function sectionText(heading: string, paragraphs: Run[][], code?: string): string[] {
  const parts = [heading, textRuns(paragraphs[0] ?? [])];
  if (code) parts.push(code);
  for (const paragraph of paragraphs.slice(1)) parts.push(textRuns(paragraph));
  return parts;
}

export function quickstartText(): string {
  const parts = [textRuns(quickstartLead), ...sectionText(scriptSection.heading, scriptSection.paragraphs, scriptSection.code)];
  for (const section of quickstartSections) parts.push(...sectionText(section.heading, section.paragraphs, section.code));
  return parts.join("\n");
}

function mdCode(section: CopySection): string {
  const lang = section.code?.trimStart().startsWith("{") ? "json" : "html";
  return docCodeMarkdown({
    lang,
    content: section.code ?? "",
    scope: section.scope,
    expectedSignal: section.expectedSignal,
  });
}

export function quickstartMarkdown(): string {
  const lines = [textRuns(quickstartLead), "", `## ${scriptSection.heading}`, ""];
  lines.push(mdRuns(scriptSection.paragraphs[0] ?? []), "", mdCode(scriptSection), "");
  for (const paragraph of scriptSection.paragraphs.slice(1)) lines.push(mdRuns(paragraph), "");
  for (const section of quickstartSections) {
    lines.push(`## ${section.heading}`, "");
    const before = section.heading === "Name the page";
    if (before) lines.push(mdRuns(section.paragraphs[0] ?? []), "");
    if (section.code) lines.push(mdCode(section), "");
    const rest = before ? section.paragraphs.slice(1) : section.paragraphs;
    for (const paragraph of rest) lines.push(mdRuns(paragraph), "");
  }
  return `${lines.join("\n").trim()}\n`;
}
