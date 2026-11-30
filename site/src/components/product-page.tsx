import { featureGroups } from "../domain/feature";
import { features, groupLabel } from "../content/features";
import { architecture, groupIntro, productLead } from "../content/product";
import { cueAttrs } from "../content/product-hypothesis";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

export function ProductPage() {
  return (
    <div className="grid gap-10">
      <header className="grid gap-3" {...cueAttrs("hero")}>
        {productLead.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </header>
      <div className="grid gap-10" {...cueAttrs("proof")}>
        {featureGroups.map((group) => (
          <section key={group} className="grid gap-4" aria-labelledby={`product-${group}`}>
            <div className="grid gap-2">
              <h2 id={`product-${group}`} className="text-lg font-semibold">{groupLabel[group]}</h2>
              <p className="text-sm text-muted-foreground">{groupIntro[group]}</p>
            </div>
            <ul className="grid gap-3">
              {features.filter((item) => item.group === group).map((item) => (
                <li key={item.key} className="grid gap-2 rounded-lg border border-border bg-card p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-medium">
                      <a href={item.path}>{item.name}</a>
                    </h3>
                    <StatusBadge feature={item.key} />
                  </div>
                  <p className="text-sm">{item.oneLiner}</p>
                  <p className="text-sm text-muted-foreground">{item.statusNote}</p>
                  {item.prUrl ? (
                    <p className="text-sm">
                      <a href={item.prUrl}>Pull request</a>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="grid gap-4" aria-labelledby="product-architecture">
        <div className="grid gap-2">
          <h2 id="product-architecture" className="text-lg font-semibold">{architecture.title}</h2>
          <p className="text-sm text-muted-foreground">{architecture.intro}</p>
        </div>
        <figure className="grid gap-4">
          <div className="grid gap-2" aria-hidden="true">
            {architecture.flow.map((row) => (
              <div key={row.join("|")} className="flex flex-wrap items-center gap-2">
                {row.map((node, index) => (
                  <span key={node} className="contents">
                    {index > 0 ? <span className="text-muted-foreground">→</span> : null}
                    <span className="rounded-md border border-border bg-secondary px-3 py-1.5 text-sm">{node}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
          <ol className="grid gap-3">
            {architecture.steps.map((step, index) => (
              <li key={step.title} className="rounded-lg border border-border bg-card p-4">
                <p className="text-sm font-medium">{index + 1}. {step.title}</p>
                <p className="mt-1 text-sm text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
          <figcaption className="text-sm text-muted-foreground">
            Two stores, then a read. The edge row is not the reader row.
          </figcaption>
        </figure>
      </section>
      <section {...cueAttrs("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
