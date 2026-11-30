import { cueAttrs, type CueSlot } from "../domain/page-hypothesis";
import type { Sourced, VsDoc } from "../domain/compare";
import { featureByKey } from "../content/features";
import { site } from "../content/site";
import { partialWin, registryRule, switchNow } from "../content/vs-shared";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

function Sources({ cell }: { cell: Sourced }) {
  return (
    <p className="text-xs text-muted-foreground">
      Checked {cell.checkedOn}.{" "}
      {cell.sources.map((source, index) => (
        <span key={source.href}>
          {index > 0 ? ", " : null}
          <a href={source.href}>{source.label}</a>
        </span>
      ))}
    </p>
  );
}

function KokumiCell({ feature }: { feature: string }) {
  const item = featureByKey(feature);
  return (
    <div className="grid gap-2">
      <StatusBadge feature={item.key} />
      <p>{item.oneLiner}</p>
      <p className="text-xs text-muted-foreground">{item.statusNote}</p>
    </div>
  );
}

export function VsPage({ doc, cue, prefix }: { doc: VsDoc; cue: CueSlot; prefix: string }) {
  const mark = (slot: CueSlot) => cueAttrs(prefix, cue, slot);
  const groups = [
    ["them", `Where ${doc.name} is ahead`],
    ["kokumi", "Where Kokumi is ahead"],
    ["split", "Each does a different half"],
  ] as const;
  return (
    <div className="grid gap-10">
      <header className="grid gap-3" {...mark("hero")}>
        <p>{registryRule}</p>
        <p>{doc.summary}</p>
        <p>{doc.stay}</p>
      </header>
      <div className="grid gap-8" {...mark("proof")}>
        {doc.giveUp?.length ? (
          <section className="grid gap-3">
            <h2 className="text-lg font-semibold">What you give up</h2>
            <ul className="grid gap-3">
              {doc.giveUp.map((item) => (
                <li key={item.value} className="grid gap-1">
                  <p>{item.value}</p>
                  <Sources cell={item} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">Kokumi compared with {doc.name}</caption>
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-3 font-medium">Question</th>
                <th className="py-2 pr-3 font-medium">Kokumi</th>
                <th className="py-2 font-medium">{doc.name}</th>
              </tr>
            </thead>
            <tbody>
              {doc.rows.map((row) => (
                <tr key={row.id} className="border-b align-top">
                  <th scope="row" className="py-3 pr-3 font-medium">{row.criterion}</th>
                  <td className="py-3 pr-3"><KokumiCell feature={row.kokumi.key} /></td>
                  <td className="py-3">
                    <div className="grid gap-2">
                      <p>{row.them.value}</p>
                      <Sources cell={row.them} />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <section className="grid gap-3">
          {groups.map(([edge, title]) => (
            <div key={edge} className="grid gap-2">
              <h2 className="text-lg font-semibold">{title}</h2>
              <ul className="list-disc pl-5">
                {doc.rows.filter((row) => row.edge === edge).map((row) => <li key={row.id}>{row.criterion}</li>)}
              </ul>
            </div>
          ))}
          <p className="text-sm text-muted-foreground">{partialWin}</p>
        </section>
      </div>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Switching</h2>
        <ol className="list-decimal pl-5">
          {switchNow.map((step) => <li key={step}>{step}</li>)}
        </ol>
        <p className="flex flex-wrap items-center gap-2">
          <a href={doc.switchPath}>Switch guide</a>
          <StatusBadge feature="import" />
        </p>
        <p className="text-sm">
          <a href="/docs/quickstart">Quickstart</a>
          {" · "}
          <a href="/features/ai-traffic">AI traffic</a>
          {" · "}
          <a href="/features/privacy">Privacy</a>
        </p>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Questions</h2>
        {doc.faqs.map((faq) => (
          <div key={faq.q} className="grid gap-1">
            <h3 className="font-medium">{faq.q}</h3>
            <p>{faq.a}</p>
          </div>
        ))}
      </section>
      <section className="grid gap-3" {...mark("cta")}>
        {site.demoSource === "fixture" ? (
          <p className="text-sm text-muted-foreground">The demo is fixture data, not a customer's traffic.</p>
        ) : null}
        <CtaBand />
      </section>
    </div>
  );
}
