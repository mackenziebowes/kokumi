import type { ReactNode } from "react";
import * as D from "../content/developers";
import { developersCue as cue } from "../content/developers-hypothesis";
import type { DevWorkbenchData } from "../domain/developers-workbench";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DevelopersWorkbench } from "./developers-workbench";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-grid min-h-10 place-items-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";
const LNK = "font-mono underline underline-offset-4";

function SpecTable({ title, headers, rows }: { title: string; headers: readonly [string, string, string]; rows: readonly [string, string, string, boolean][] }) {
  return (
    <section className={SEC}>
      <h2 className={H2}>{title}</h2>
      <div className="overflow-x-auto border border-border bg-card">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="bg-background font-mono text-xs text-muted-foreground">
            <tr className="border-b border-border">{headers.map((h) => <th key={h} className="px-4 py-2.5 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map(([c1, c2, c3, m]) => (
              <tr key={c1} className="border-b border-border/60 align-top last:border-0">
                <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{c1}</th>
                <td className={`px-4 py-3${m ? " font-mono text-xs text-foreground" : ""}`}>{c2}</td>
                <td className={`px-4 py-3 text-muted-foreground${m ? " font-mono text-xs" : ""}`}>{c3}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function DevelopersPage({ data, workbench, children }: { data: DevWorkbenchData; workbench?: ReactNode; children?: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...cue("hero")}>
        <p className="text-base leading-7 text-foreground">{D.developersLead}</p>
        <DocTwinBar path={D.developersPath} />
      </section>

      <KeyFactsStrip facts={D.developersKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...cue("proof")}>
        <h2 className={H2}>Inspect Worker invariants and D1 blast radius</h2>
        {workbench ?? children ?? <DevelopersWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a href="/docs/quickstart" data-slot="button" {...eventAttrs({ name: "deploy_click", label: "Deploy on Cloudflare" })} className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}>Quickstart</a>
          <a href="/demo" data-slot="button" {...eventAttrs({ name: "demo_open", label: "Open live demo" })} className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}>Open live demo</a>
          <span className="text-sm text-muted-foreground">Read <a href="/docs/api" className={LNK}>/docs/api</a> for routes and token scopes or <a href="/features/cli" className={LNK}>/features/cli</a> for agent safety.</span>
        </div>
      </section>

      <SpecTable title="Stack comparison" headers={["Stack", "Runtime", "Boundary"]} rows={D.developersCompareRows.map((r) => [r.stack, r.runtime, r.boundary, false])} />
      <SpecTable title="Shipped vs planned architecture" headers={["Capability", "State", "Detail"]} rows={D.developersBoundaryRows.map((r) => [r.capability, r.state, r.detail, true])} />

      <section className={SEC}><h2 className={H2}>Deploy and verify</h2><DocCode lang="sh" code={D.developersDeploySnippet} scope={{ kind: "mutate", reversible: true }} /></section>
      <section className={SEC}><h2 className={H2}>Read API and token scopes</h2><DocCode lang="sh" code={D.developersApiSnippet} scope={{ kind: "read" }} /></section>
      <section className={SEC}><h2 className={H2}>Questions</h2><FaqList items={D.developersFaqs} /></section>
      <section className={SEC}><h2 className={H2}>Related</h2><RelatedCards links={D.developersRelated} /></section>
      <section {...cue("cta")}><CtaBand audience="developers" currentPath={D.developersPath} /></section>
    </div>
  );
}
