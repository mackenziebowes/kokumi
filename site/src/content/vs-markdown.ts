import type { Sourced, VsDoc } from "../domain/compare";
import { statusLabel } from "../domain/status";
import { featureByKey } from "./features";
import { comparisonDocs, vsIndex } from "./vs-index";
import { partialWin, registryRule, switchNow } from "./vs-shared";

function sources(cell: Sourced): string {
  return cell.sources.map((source) => `${source.label}: ${source.href}`).join(", ");
}

function kokumiBlock(key: string): string[] {
  const feature = featureByKey(key);
  return [`Kokumi (${statusLabel[feature.status]}): ${feature.oneLiner}`, "", feature.statusNote];
}

export function comparisonMarkdown(doc: VsDoc): string {
  const lines = [
    registryRule,
    "",
    doc.summary,
    "",
    `## Stay on ${doc.name} if`,
    "",
    doc.stay,
    "",
    "## Switch to Kokumi if",
    "",
    doc.switchTo,
    "",
  ];
  if (doc.giveUp?.length) {
    lines.push("## What you give up", "");
    for (const item of doc.giveUp) {
      lines.push(`- ${item.value}`, `  Checked ${item.checkedOn}. ${sources(item)}`, "");
    }
  }
  lines.push("## Comparison", "");
  for (const row of doc.rows) {
    lines.push(`### ${row.criterion}`, "", ...kokumiBlock(row.kokumi.key), "", `${doc.name}: ${row.them.value}`, "");
    lines.push(`Checked ${row.them.checkedOn}. ${sources(row.them)}`, "");
  }
  const edgeTitle = { them: `${doc.name} is ahead`, kokumi: "Kokumi is ahead", split: "Each does a different half" } as const;
  for (const edge of ["them", "kokumi", "split"] as const) {
    lines.push(`## ${edgeTitle[edge]}`, "");
    for (const row of doc.rows) if (row.edge === edge) lines.push(`- ${row.criterion}`);
    lines.push("");
  }
  lines.push(partialWin, "", "## Switching", "");
  for (const step of switchNow) lines.push(`- ${step}`);
  const importer = featureByKey("import");
  lines.push("", `Importer: ${statusLabel[importer.status]}. ${importer.statusNote}`, "", doc.switchPath, "", "## Questions", "");
  for (const faq of doc.faqs) lines.push(`### ${faq.q}`, "", faq.a, "");
  return `${lines.join("\n").trim()}\n`;
}

export function indexMarkdown(): string {
  const lines = [registryRule, "", vsIndex.summary, "", vsIndex.stay, "", "## Comparison", ""];
  const [first] = comparisonDocs;
  if (!first) return `${lines.join("\n")}\n`;
  for (const row of first.rows) {
    lines.push(`### ${row.criterion}`, "", ...kokumiBlock(row.kokumi.key), "");
    for (const doc of comparisonDocs) {
      const theirs = doc.rows.find((item) => item.id === row.id);
      if (!theirs) continue;
      lines.push(`${doc.name}: ${theirs.them.value}`, `Checked ${theirs.them.checkedOn}. ${sources(theirs.them)}`, "");
    }
  }
  lines.push("## Later", "");
  for (const link of vsIndex.later) lines.push(`- ${link.label}: ${link.href}`);
  lines.push("", "## Questions", "");
  for (const faq of vsIndex.faqs) lines.push(`### ${faq.q}`, "", faq.a, "");
  return `${lines.join("\n").trim()}\n`;
}
