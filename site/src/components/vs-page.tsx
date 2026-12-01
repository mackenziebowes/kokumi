import { cueAttrs, type CueSlot } from "../domain/page-hypothesis";
import type { VsDoc } from "../domain/compare";
import { featureByKey } from "../content/features";
import { site } from "../content/site";
import { switchNow } from "../content/vs-shared";
import { CtaBand } from "./cta-band";
import { FaqList } from "./faq-list";
import { StatusBadge } from "./status-badge";
import { VsDecisionBox, VsEdgeSummary, VsSources, VsVerdictChip } from "./vs-decision";

function KokumiCell({ feature }: { feature: string }) {
  const item = featureByKey(feature);
  return (
    <div className="grid gap-2">
      <div><StatusBadge feature={item.key} /></div>
      <p>{item.oneLiner}</p>
      <p className="text-xs text-[var(--sumi-muted)]">{item.statusNote}</p>
    </div>
  );
}

export function VsPage({ doc, cue, prefix }: { doc: VsDoc; cue: CueSlot; prefix: string }) {
  const mark = (slot: CueSlot) => cueAttrs(prefix, cue, slot);

  return (
    <div className="grid gap-10">
      <VsDecisionBox doc={doc} markAttrs={mark("hero")} />

      <div className="grid gap-8" {...mark("proof")}>
        {doc.giveUp?.length ? (
          <section className="grid gap-3 border border-border bg-[var(--washi-card)] p-5">
            <h2 className="font-heading text-lg font-semibold text-[var(--sumi)]">What you give up</h2>
            <ul className="grid gap-3 md:grid-cols-2">
              {doc.giveUp.map((item) => (
                <li key={item.value} className="grid gap-1 border border-border/70 bg-[var(--washi)] p-3.5">
                  <p className="text-sm text-[var(--sumi)]">{item.value}</p>
                  <VsSources cell={item} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <div className="overflow-x-auto border border-border bg-[var(--washi-card)]">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Kokumi compared with {doc.name}</caption>
            <thead className="bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">Question</th>
                <th className="px-4 py-2.5 font-medium">Kokumi</th>
                <th className="px-4 py-2.5 font-medium">{doc.name}</th>
              </tr>
            </thead>
            <tbody>
              {doc.rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3.5 font-medium text-[var(--sumi)]">
                    <div className="grid justify-items-start gap-2">
                      <span>{row.criterion}</span>
                      <VsVerdictChip edge={row.edge} themName={doc.name} />
                    </div>
                  </th>
                  <td className="px-4 py-3.5"><KokumiCell feature={row.kokumi.key} /></td>
                  <td className="px-4 py-3.5">
                    <div className="grid gap-2">
                      <p>{row.them.value}</p>
                      <VsSources cell={row.them} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <VsEdgeSummary doc={doc} />
      </div>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-lg font-semibold text-[var(--sumi)]">Switching</h2>
        <ol className="grid list-decimal gap-1.5 pl-5 text-sm leading-6">
          {switchNow.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p className="flex flex-wrap items-center gap-2">
          <a href={doc.switchPath} className="underline underline-offset-4">Switch guide</a>
          <StatusBadge feature="import" />
        </p>
        <p className="font-mono text-xs text-[var(--sumi-muted)]">
          <a href="/docs/quickstart" className="underline underline-offset-4">Quickstart</a>
          {" · "}
          <a href="/features/ai-traffic" className="underline underline-offset-4">AI traffic</a>
          {" · "}
          <a href="/features/privacy" className="underline underline-offset-4">Privacy</a>
        </p>
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-lg font-semibold text-[var(--sumi)]">Questions</h2>
        <FaqList items={doc.faqs} />
      </section>

      <section className="grid gap-3" {...mark("cta")}>
        {site.demoSource === "fixture" ? (
          <p className="text-sm text-[var(--sumi-muted)]">The demo is fixture data, not a customer's traffic.</p>
        ) : null}
        <CtaBand />
      </section>
    </div>
  );
}
