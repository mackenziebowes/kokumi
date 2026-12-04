import type { ReactNode } from "react";
import {
  importApiSnippet,
  importCliSnippet,
  importContractRows,
  importFaqs,
  importKeyFacts,
  importLead,
  importPath,
  importRelated,
} from "../content/import";
import { importCue } from "../content/import-hypothesis";
import type { ImportWorkbenchData } from "../domain/import-workbench";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { ImportWorkbench } from "./import-workbench";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-grid min-h-10 place-items-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";
const TH = "px-4 py-2.5 font-medium";

export function ImportPage({ data, workbench, children }: { data: ImportWorkbenchData; workbench?: ReactNode; children?: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...importCue("hero")}>
        <p className="text-base leading-7 text-foreground">{importLead}</p>
        <DocTwinBar path={importPath} />
      </section>

      <KeyFactsStrip facts={importKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...importCue("proof")}>
        <h2 className={H2}>Simulate Umami and Plausible normalization before writing D1</h2>
        {workbench ?? children ?? <ImportWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a href="/deploy" data-slot="button" {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "import" })} className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}>Deploy Kokumi</a>
          <a href="/demo" data-slot="button" {...eventAttrs({ name: "demo_open", label: "Open import in demo", feature: "import" })} className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}>Open demo</a>
          <span className="text-sm text-muted-foreground">Read <a href="/docs/cli" className="font-mono underline underline-offset-4">/docs/cli</a> for import flags, batch keys, and exit codes.</span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Normalization and replay contract</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border"><th className={TH}>Rule</th><th className={TH}>Detail</th><th className={TH}>Guarantee</th></tr>
            </thead>
            <tbody>
              {importContractRows.map((row) => (
                <tr key={row.rule} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.rule}</th>
                  <td className="px-4 py-3 text-muted-foreground">{row.detail}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.guarantee}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={SEC}><h2 className={H2}>CLI import workflow</h2><DocCode lang="sh" code={importCliSnippet} scope={{ kind: "mutate", reversible: true }} /></section>
      <section className={SEC}><h2 className={H2}>Idempotent HTTP import endpoint</h2><DocCode lang="sh" code={importApiSnippet} scope={{ kind: "mutate", reversible: true }} /></section>
      <section className={SEC}><h2 className={H2}>Questions</h2><FaqList items={importFaqs} /></section>
      <section className={SEC}><h2 className={H2}>Related</h2><RelatedCards links={importRelated} /></section>
      <section {...importCue("cta")}><CtaBand currentPath={importPath} /></section>
    </div>
  );
}
