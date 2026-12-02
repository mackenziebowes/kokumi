import { docCodeMarkdown, type DocCodeSpec } from "./doc-code";
import { codexGroupToMarkdown, type CodexGroup } from "./reference-codex";

export type CopyRun = string | { text: string; href?: string; code?: boolean; feature?: string };

export type DocTable = {
  headers: string[];
  rows: string[][];
};

export type DocSection = {
  id: string;
  heading: string;
  paragraphs: CopyRun[][];
  code?: DocCodeSpec;
  table?: DocTable;
  codex?: CodexGroup;
};

export type DocKeyFact = {
  label: string;
  value: string;
};

export type DocFaq = {
  q: string;
  a: string;
};

export type DocSpec = {
  path: string;
  description: string;
  lead: CopyRun[];
  keyFacts?: DocKeyFact[];
  sections: DocSection[];
  faqs?: DocFaq[];
  related: { href: string; label: string }[];
};

function runToMd(run: CopyRun): string {
  if (typeof run === "string") return run;
  if (run.href) return `[${run.text}](${run.href})`;
  if (run.code) return `\`${run.text}\``;
  return run.text;
}

function tableToMd(table: DocTable): string {
  const esc = (cell: string) => cell.replaceAll("|", "\\|");
  const head = `| ${table.headers.map(esc).join(" | ")} |`;
  const sep = `| ${table.headers.map(() => "---").join(" | ")} |`;
  const body = table.rows.map((r) => `| ${r.map(esc).join(" | ")} |`);
  return [head, sep, ...body].join("\n");
}

export function docMarkdown(spec: DocSpec): string {
  const out: string[] = [spec.lead.map(runToMd).join("")];
  if (spec.keyFacts?.length) {
    out.push("## Key facts");
    out.push(spec.keyFacts.map((f) => `- **${f.label}:** ${f.value}`).join("\n"));
  }
  for (const s of spec.sections) {
    out.push(`## ${s.heading}`);
    for (const p of s.paragraphs) {
      out.push(p.map(runToMd).join(""));
    }
    if (s.code) {
      out.push(docCodeMarkdown(s.code));
    }
    if (s.table) {
      out.push(tableToMd(s.table));
    }
    if (s.codex) {
      out.push(codexGroupToMarkdown(s.codex));
    }
  }
  if (spec.faqs?.length) {
    out.push("## Questions");
    for (const faq of spec.faqs) {
      out.push(`### ${faq.q}`, faq.a);
    }
  }
  if (spec.related.length) {
    out.push("## Related");
    out.push(spec.related.map((r) => `- [${r.label}](${r.href})`).join("\n"));
  }
  return out.join("\n\n");
}
