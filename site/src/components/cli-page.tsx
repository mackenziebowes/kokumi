import type { ReactNode } from "react";
import {
  cliCompareRows,
  cliFaqs,
  cliKeyFacts,
  cliLead,
  cliOnboardSnippet,
  cliPath,
  cliRelated,
  cliStandupSnippet,
} from "../content/cli";
import { cliCue } from "../content/cli-hypothesis";
import type { CliWorkbenchData } from "../domain/cli-workbench";
import { eventAttrs } from "../ports/events";
import { CliWorkbench } from "./cli-workbench";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-flex min-h-10 items-center justify-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";

export function CliPage({
  data,
  workbench,
  children,
}: {
  data: CliWorkbenchData;
  workbench?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...cliCue("hero")}>
        <p className="text-base leading-7 text-foreground">{cliLead}</p>
        <DocTwinBar path={cliPath} />
      </section>

      <KeyFactsStrip facts={cliKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...cliCue("proof")}>
        <h2 className={H2}>Simulate the CLI safety contract</h2>
        {workbench ?? children ?? <CliWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a
            href="/demo"
            data-slot="button"
            {...eventAttrs({ name: "demo_open", label: "Open CLI demo", feature: "cli" })}
            className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}
          >
            Open CLI demo
          </a>
          <a
            href="/deploy"
            data-slot="button"
            {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "cli" })}
            className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}
          >
            Deploy Kokumi
          </a>
          <span className="text-sm text-muted-foreground">
            Read <a href="/docs/cli" className="font-mono underline underline-offset-4">/docs/cli</a> for the full 20-command codex, exit code contract, and setup steps.
          </span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>CLI vs manual alternatives</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">Approach</th>
                <th className="px-4 py-2.5 font-medium">Isolation &amp; budget</th>
                <th className="px-4 py-2.5 font-medium">Failure &amp; scope</th>
              </tr>
            </thead>
            <tbody>
              {cliCompareRows.map((row) => (
                <tr key={row.approach} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.approach}</th>
                  <td className="px-4 py-3">{row.isolation}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.failure}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Morning agent standup</h2>
        <DocCode lang="sh" code={cliStandupSnippet} scope={{ kind: "read" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Guided onboarding and handover</h2>
        <DocCode lang="sh" code={cliOnboardSnippet} scope={{ kind: "mutate", reversible: true }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Questions</h2>
        <FaqList items={cliFaqs} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Related</h2>
        <RelatedCards links={cliRelated} />
      </section>

      <section {...cliCue("cta")}>
        <CtaBand currentPath={cliPath} />
      </section>
    </div>
  );
}
