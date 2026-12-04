import type { ReactNode } from "react";
import {
  campaignLinksApiSnippet,
  campaignLinksCliSnippet,
  campaignLinksFaqs,
  campaignLinksKeyFacts,
  campaignLinksLead,
  campaignLinksPath,
  campaignLinksRelated,
  redirectContractRows,
} from "../content/campaign-links";
import { campaignLinksCue } from "../content/campaign-links-hypothesis";
import type { CampaignLinksWorkbenchData } from "../domain/campaign-links-workbench";
import { eventAttrs } from "../ports/events";
import { CampaignLinksWorkbench } from "./campaign-links-workbench";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
import { FaqList } from "./faq-list";
import { KeyFactsStrip } from "./key-facts-strip";
import { RelatedCards } from "./related-cards";

const SEC = "grid min-w-0 gap-3 border-t border-border/60 pt-6";
const H2 = "font-heading text-xl font-semibold text-foreground";
const BTN = "inline-flex min-h-10 items-center justify-center border px-5 py-2 font-mono text-xs font-medium no-underline transition-colors";

export function CampaignLinksPage({
  data,
  workbench,
  children,
}: {
  data: CampaignLinksWorkbenchData;
  workbench?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-8">
      <section className="grid gap-4" {...campaignLinksCue("hero")}>
        <p className="text-base leading-7 text-foreground">{campaignLinksLead}</p>
        <DocTwinBar path={campaignLinksPath} />
      </section>

      <KeyFactsStrip facts={campaignLinksKeyFacts} />

      <section className="grid min-w-0 gap-4 border-t border-border/60 pt-6" {...campaignLinksCue("proof")}>
        <h2 className={H2}>Inspect redirects and funnel drop-off</h2>
        {workbench ?? children ?? <CampaignLinksWorkbench data={data} />}
        <div className="grid items-center gap-3 border border-border bg-card p-4 sm:grid-cols-[auto_auto_1fr]">
          <a
            href="/demo"
            data-slot="button"
            {...eventAttrs({ name: "demo_open", label: "Open campaign demo", feature: "campaign-links" })}
            className={`${BTN} border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]`}
          >
            Open campaign demo
          </a>
          <a
            href="/deploy"
            data-slot="button"
            {...eventAttrs({ name: "deploy_click", label: "Deploy Kokumi", feature: "campaign-links" })}
            className={`${BTN} border-border bg-background text-foreground hover:bg-muted/70`}
          >
            Deploy Kokumi
          </a>
          <span className="text-sm text-muted-foreground">Four fixture rows covering /go/x/launch, ig/offer drop-off, organic HN, and archived nl/dec-1.</span>
        </div>
      </section>

      <section className={SEC}>
        <h2 className={H2}>Redirect and beacon contract</h2>
        <div className="overflow-x-auto border border-border bg-card">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-background font-mono text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">Event</th>
                <th className="px-4 py-2.5 font-medium">Trigger</th>
                <th className="px-4 py-2.5 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {redirectContractRows.map((row) => (
                <tr key={row.event} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-mono text-xs font-semibold text-foreground">{row.event}</th>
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
        <DocCode lang="sh" code={campaignLinksCliSnippet} scope={{ kind: "read" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Read and Write API</h2>
        <DocCode lang="sh" code={campaignLinksApiSnippet} scope={{ kind: "read" }} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Questions</h2>
        <FaqList items={campaignLinksFaqs} />
      </section>

      <section className={SEC}>
        <h2 className={H2}>Related</h2>
        <RelatedCards links={campaignLinksRelated} />
      </section>

      <section {...campaignLinksCue("cta")}>
        <CtaBand currentPath={campaignLinksPath} />
      </section>
    </div>
  );
}
