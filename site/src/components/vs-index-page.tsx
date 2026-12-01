import type { CueSlot } from "../domain/page-hypothesis";
import { cueAttrs } from "../domain/page-hypothesis";
import { featureByKey } from "../content/features";
import { comparisonDocs, vsIndex } from "../content/vs-index";
import { registryRule } from "../content/vs-shared";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

function KokumiCompact({ feature }: { feature: string }) {
  const item = featureByKey(feature);
  return (
    <div className="grid gap-1">
      <StatusBadge feature={item.key} />
      <p className="text-xs text-muted-foreground">{item.statusNote}</p>
    </div>
  );
}

export function VsIndexPage({ cue, prefix, hideCta = false }: { cue: CueSlot; prefix: string; hideCta?: boolean }) {
  const mark = (slot: CueSlot) => cueAttrs(prefix, cue, slot);
  const [first] = comparisonDocs;
  return (
    <div className="grid gap-10">
      <header className="grid gap-3" {...mark("hero")}>
        <p>{registryRule}</p>
        <p>{vsIndex.summary}</p>
        <p>{vsIndex.stay}</p>
      </header>
      <div className="overflow-x-auto" {...mark("proof")}>
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">Kokumi compared with Umami, Plausible, and Google Analytics</caption>
          <thead>
            <tr className="border-b text-left">
              <th className="py-2 pr-3 font-medium">Question</th>
              <th className="py-2 pr-3 font-medium">Kokumi</th>
              {comparisonDocs.map((doc) => (
                <th key={doc.path} className="py-2 pr-3 font-medium">
                  <a href={doc.path}>{doc.name}</a>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {first?.rows.map((row) => (
              <tr key={row.id} className="border-b align-top">
                <th scope="row" className="py-3 pr-3 font-medium">{row.criterion}</th>
                <td className="min-w-40 py-3 pr-3"><KokumiCompact feature={row.kokumi.key} /></td>
                {comparisonDocs.map((doc) => {
                  const theirs = doc.rows.find((item) => item.id === row.id);
                  if (!theirs) return <td key={doc.path} />;
                  return (
                    <td key={doc.path} className="min-w-52 py-3 pr-3">
                      <div className="grid gap-2">
                        <p>{theirs.them.value}</p>
                        <p className="text-xs text-muted-foreground">
                          Checked {theirs.them.checkedOn}.{" "}
                          {theirs.them.sources.map((source, index) => (
                            <span key={source.href}>
                              {index > 0 ? ", " : null}
                              <a href={source.href}>{source.label}</a>
                            </span>
                          ))}
                        </p>
                        <a href={doc.path}>Full comparison</a>
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Not written yet</h2>
        <ul className="list-disc pl-5">
          {vsIndex.later.map((link) => (
            <li key={link.href}><a href={link.href}>{link.label}</a></li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Questions</h2>
        {vsIndex.faqs.map((faq) => (
          <div key={faq.q} className="grid gap-1">
            <h3 className="font-medium">{faq.q}</h3>
            <p>{faq.a}</p>
          </div>
        ))}
      </section>
      {!hideCta ? (
        <section {...mark("cta")}>
          <CtaBand />
        </section>
      ) : null}
    </div>
  );
}
