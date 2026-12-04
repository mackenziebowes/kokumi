import type { ReactNode } from "react";
import {
  goalContractRows,
  goalsApiSnippet,
  goalsCliSnippet,
  goalsFaqs,
  goalsHeaderSnippet,
  goalsKeyFacts,
  goalsLead,
  goalsPath,
  goalsRelated,
} from "../content/goals";
import { goalsCue } from "../content/goals-hypothesis";
import type { GoalsWorkbenchData } from "../domain/goals-workbench";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { GoalsWorkbench } from "./goals-workbench";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-flex min-h-10 items-center justify-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";

export function GoalsPage({
  data,
  workbench,
  children,
}: {
  data: GoalsWorkbenchData;
  workbench?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...goalsCue("hero")}>
        <p className="text-base leading-7 text-foreground">{goalsLead}</p>
        <DocTwinBar path={goalsPath} />
      </section>

      <KeyFactsStrip facts={goalsKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...goalsCue("proof")}>
        <h2 className={H2}>Compile and test a goal contract</h2>
        {workbench ?? children ?? <GoalsWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a
            href="/demo"
            data-slot="button"
            {...eventAttrs({ name: "demo_open", label: "Open goals in demo", feature: "goals" })}
            className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}
          >
            Open goals in demo
          </a>
          <a
            href="/deploy"
            data-slot="button"
            {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "goals" })}
            className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}
          >
            Deploy Kokumi
          </a>
          <span className="text-sm text-muted-foreground">
            GET /api/v1/goals lists rules; /api/v1/components and /tools report event counts. Same-day entry-path conversion joins sit on the Tier 4 roadmap.
          </span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Goal contract and capture modes</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">Mode</th>
                <th className="px-4 py-2.5 font-medium">Trigger</th>
                <th className="px-4 py-2.5 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {goalContractRows.map((row) => (
                <tr key={row.mode} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.mode}</th>
                  <td className="px-4 py-3">{row.trigger}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>CLI workflow</h2>
        <DocCode lang="sh" code={goalsCliSnippet} scope={{ kind: "mutate", reversible: true }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Server header and client event</h2>
        <DocCode lang="js" code={goalsHeaderSnippet} scope={{ kind: "embed" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Read and Write API</h2>
        <DocCode lang="sh" code={goalsApiSnippet} scope={{ kind: "mutate", reversible: true }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Questions</h2>
        <FaqList items={goalsFaqs} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Related</h2>
        <RelatedCards links={goalsRelated} />
      </section>

      <section {...goalsCue("cta")}>
        <CtaBand currentPath={goalsPath} />
      </section>
    </div>
  );
}
