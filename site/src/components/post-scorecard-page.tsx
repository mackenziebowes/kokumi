import type { ReactNode } from "react";
import {
  checkpointContractRows,
  postScorecardCliSnippet,
  postScorecardFaqs,
  postScorecardKeyFacts,
  postScorecardLead,
  postScorecardMetaSnippet,
  postScorecardPath,
  postScorecardRelated,
} from "../content/post-scorecard";
import { postScorecardCue } from "../content/post-scorecard-hypothesis";
import type { ScorecardWorkbenchData } from "../domain/post-scorecard-workbench";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { KeyFactsStrip } from "./key-facts-strip";
import { PostScorecardWorkbench } from "./post-scorecard-workbench";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-flex min-h-10 items-center justify-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";

export function PostScorecardPage({
  data,
  workbench,
  children,
}: {
  data: ScorecardWorkbenchData;
  workbench?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...postScorecardCue("hero")}>
        <p className="text-base leading-7 text-foreground">{postScorecardLead}</p>
        <DocTwinBar path={postScorecardPath} />
      </section>

      <KeyFactsStrip facts={postScorecardKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...postScorecardCue("proof")}>
        <h2 className={H2}>Inspect real post scorecards</h2>
        {workbench ?? children ?? <PostScorecardWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a
            href="/demo"
            data-slot="button"
            {...eventAttrs({ name: "demo_open", label: "Open all 5 scorecards in demo", feature: "post-scorecard" })}
            className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}
          >
            Open all 5 scorecards in demo
          </a>
          <a
            href="/deploy"
            data-slot="button"
            {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "post-scorecard" })}
            className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}
          >
            Deploy Kokumi
          </a>
          <span className="text-sm text-muted-foreground">Five live fixture posts plus an unlabelled date example.</span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Checkpoint states</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">State</th>
                <th className="px-4 py-2.5 font-medium">When emitted</th>
                <th className="px-4 py-2.5 font-medium">Display</th>
              </tr>
            </thead>
            <tbody>
              {checkpointContractRows.map((row) => (
                <tr key={row.state} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.state}</th>
                  <td className="px-4 py-3">{row.meaning}</td>
                  <td className="px-4 py-3 font-mono text-xs text-muted-foreground">{row.display}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Opt-in HTML meta tags</h2>
        <DocCode lang="html" code={postScorecardMetaSnippet} scope={{ kind: "embed" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>CLI and Read API</h2>
        <DocCode lang="sh" code={postScorecardCliSnippet} scope={{ kind: "read" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Questions</h2>
        <FaqList items={postScorecardFaqs} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Related</h2>
        <RelatedCards links={postScorecardRelated} />
      </section>

      <section {...postScorecardCue("cta")}>
        <CtaBand currentPath={postScorecardPath} />
      </section>
    </div>
  );
}
