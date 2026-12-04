import type { ReactNode } from "react";
import {
  dataHealthApiSnippet,
  dataHealthCliSnippet,
  dataHealthContractRows,
  dataHealthFaqs,
  dataHealthKeyFacts,
  dataHealthLead,
  dataHealthPath,
  dataHealthRelated,
} from "../content/data-health";
import { dataHealthCue } from "../content/data-health-hypothesis";
import type { DataHealthWorkbenchData } from "../domain/data-health-workbench";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DataHealthWorkbench } from "./data-health-workbench";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-grid min-h-10 place-items-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";
const TH = "px-4 py-2.5 font-medium";

export function DataHealthPage({ data, workbench, children }: { data: DataHealthWorkbenchData; workbench?: ReactNode; children?: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...dataHealthCue("hero")}>
        <p className="text-base leading-7 text-foreground">{dataHealthLead}</p>
        <DocTwinBar path={dataHealthPath} />
      </section>

      <KeyFactsStrip facts={dataHealthKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...dataHealthCue("proof")}>
        <h2 className={H2}>Simulate beacon outages, canary drift, and quota limits</h2>
        {workbench ?? children ?? <DataHealthWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a href="/demo" data-slot="button" {...eventAttrs({ name: "demo_open", label: "Open health in demo", feature: "data-health" })} className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}>Open health in demo</a>
          <a href="/deploy" data-slot="button" {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "data-health" })} className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}>Deploy Kokumi</a>
          <span className="text-sm text-muted-foreground">Read <a href="/docs/cli" className="font-mono underline underline-offset-4">/docs/cli</a> for health exit codes (0, 3, 5) and cron checks.</span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Precedence and failure contract</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border"><th className={TH}>Condition</th><th className={TH}>Health state</th><th className={TH}>CLI exit</th><th className={TH}>Dashboard banner</th></tr>
            </thead>
            <tbody>
              {dataHealthContractRows.map((row) => (
                <tr key={row.state} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.condition}</th>
                  <td className="px-4 py-3 font-mono text-xs">{row.state}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.exit}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.banner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={SEC}><h2 className={H2}>CLI and post-deploy check</h2><DocCode lang="sh" code={dataHealthCliSnippet} scope={{ kind: "read" }} /></section>
      <section className={SEC}><h2 className={H2}>Read API health endpoint</h2><DocCode lang="sh" code={dataHealthApiSnippet} scope={{ kind: "read" }} /></section>
      <section className={SEC}><h2 className={H2}>Questions</h2><FaqList items={dataHealthFaqs} /></section>
      <section className={SEC}><h2 className={H2}>Related</h2><RelatedCards links={dataHealthRelated} /></section>
      <section {...dataHealthCue("cta")}><CtaBand currentPath={dataHealthPath} /></section>
    </div>
  );
}
