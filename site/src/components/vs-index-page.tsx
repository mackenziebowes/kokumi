import type { CueSlot } from "../domain/page-hypothesis";
import { cueAttrs } from "../domain/page-hypothesis";
import { featureByKey } from "../content/features";
import { comparisonDocs, vsIndex } from "../content/vs-index";
import { registryRule } from "../content/vs-shared";
import { CtaBand } from "./cta-band";
import { FaqList } from "./faq-list";
import { RelatedCards } from "./related-cards";
import { StatusBadge } from "./status-badge";
import { VsSources } from "./vs-decision";

function KokumiCompact({ feature }: { feature: string }) {
  const item = featureByKey(feature);
  return (
    <div className="grid gap-1.5">
      <div><StatusBadge feature={item.key} /></div>
      <p className="text-xs leading-5 text-[var(--sumi-muted)]">{item.statusNote}</p>
    </div>
  );
}

export function VsIndexPage({ cue, prefix, hideCta = false }: { cue: CueSlot; prefix: string; hideCta?: boolean }) {
  const mark = (slot: CueSlot) => cueAttrs(prefix, cue, slot);
  const [first] = comparisonDocs;
  return (
    <div className="grid gap-10">
      <header className="grid gap-4 md:grid-cols-2" {...mark("hero")}>
        <section className="grid content-start gap-2.5 border border-border bg-[var(--washi-card)] p-5">
          <h2 className="font-heading text-base font-semibold text-[var(--sumi)]">Stay with what works</h2>
          <p className="text-sm leading-6 text-[var(--sumi)]">{vsIndex.stay}</p>
        </section>
        <section className="grid content-start gap-2.5 border border-border border-t-2 border-t-[var(--band-verified-ink)] bg-[var(--washi-card)] p-5">
          <h2 className="font-heading text-base font-semibold text-[var(--sumi)]">Where Kokumi differs</h2>
          <p className="text-sm leading-6 text-[var(--sumi)]">{vsIndex.summary}</p>
          <p className="border-t border-border/60 pt-2.5 text-xs leading-5 text-[var(--sumi-muted)]">
            {registryRule}
          </p>
        </section>
      </header>

      <div className="overflow-x-auto border border-border bg-[var(--washi-card)]" {...mark("proof")}>
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">Kokumi compared with Umami, Plausible, and Google Analytics</caption>
          <thead className="bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]">
            <tr className="border-b border-border">
              <th className="px-4 py-2.5 font-medium">Question</th>
              <th className="px-4 py-2.5 font-medium">Kokumi</th>
              {comparisonDocs.map((doc) => (
                <th key={doc.path} className="px-4 py-2.5 font-medium">
                  <a href={doc.path} className="underline underline-offset-4">{doc.name}</a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {first?.rows.map((row) => (
              <tr key={row.id} className="border-b border-border/60 align-top last:border-0">
                <th scope="row" className="px-4 py-3.5 font-medium text-[var(--sumi)]">{row.criterion}</th>
                <td className="min-w-44 px-4 py-3.5"><KokumiCompact feature={row.kokumi.key} /></td>
                {comparisonDocs.map((doc) => {
                  const theirs = doc.rows.find((item) => item.id === row.id);
                  if (!theirs) return <td key={doc.path} />;
                  return (
                    <td key={doc.path} className="min-w-52 px-4 py-3.5">
                      <div className="grid gap-2">
                        <p>{theirs.them.value}</p>
                        <VsSources cell={theirs.them} />
                        <a href={doc.path} className="font-mono text-xs underline underline-offset-4">Full comparison</a>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">Not written yet</h2>
        <RelatedCards links={vsIndex.later} />
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">Questions</h2>
        <FaqList items={vsIndex.faqs} />
      </section>

      {!hideCta ? (
        <section {...mark("cta")}>
          <CtaBand />
        </section>
      ) : null}
    </div>
  );
}
