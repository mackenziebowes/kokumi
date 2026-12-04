import type { ReactNode } from "react";
import {
  journeysApiSnippet,
  journeysContractRows,
  journeysFaqs,
  journeysInstrumentSnippet,
  journeysKeyFacts,
  journeysLead,
  journeysPath,
  journeysRelated,
} from "../content/journeys";
import { journeysCue } from "../content/journeys-hypothesis";
import type { JourneysWorkbenchData } from "../domain/journeys-trace";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { JourneysWorkbench } from "./journeys-workbench";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-grid min-h-10 place-items-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";
const TH = "px-4 py-2.5 font-medium";

export function JourneysPage({
  data,
  workbench,
  children,
}: {
  data: JourneysWorkbenchData;
  workbench?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...journeysCue("hero")}>
        <p className="text-base leading-7 text-foreground">{journeysLead}</p>
        <DocTwinBar path={journeysPath} />
      </section>

      <KeyFactsStrip facts={journeysKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...journeysCue("proof")}>
        <h2 className={H2}>Trace one visit across three cookie-free D1 tables</h2>
        {workbench ?? children ?? <JourneysWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a
            href="/deploy"
            data-slot="button"
            {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "journeys" })}
            className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}
          >
            Deploy Kokumi
          </a>
          <a
            href="/demo"
            data-slot="button"
            {...eventAttrs({ name: "demo_open", label: "Open journeys in demo", feature: "journeys" })}
            className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}
          >
            Open demo
          </a>
          <span className="text-sm text-muted-foreground">
            Read <a href="/docs/api" className="font-mono underline underline-offset-4">/docs/api</a> for /internal, /links, and /tools parameters and row caps.
          </span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Three-plane journey contract</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className={TH}>Plane</th>
                <th className={TH}>Endpoint</th>
                <th className={TH}>Table</th>
                <th className={TH}>Detail</th>
              </tr>
            </thead>
            <tbody>
              {journeysContractRows.map((row) => (
                <tr key={row.plane} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.plane}</th>
                  <td className="px-4 py-3 font-mono text-xs text-foreground">{row.endpoint}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.table}</td>
                  <td className="px-4 py-3 text-muted-foreground">{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Link instrumentation</h2>
        <DocCode lang="html" code={journeysInstrumentSnippet} scope={{ kind: "embed" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Read API queries</h2>
        <DocCode lang="sh" code={journeysApiSnippet} scope={{ kind: "read" }} />
      </section>

      <section className={SEC}><h2 className={H2}>Questions</h2><FaqList items={journeysFaqs} /></section>
      <section className={SEC}><h2 className={H2}>Related</h2><RelatedCards links={journeysRelated} /></section>
      <section {...journeysCue("cta")}><CtaBand currentPath={journeysPath} /></section>
    </div>
  );
}
