import { featureGroups } from "../domain/feature";
import { features, groupLabel } from "../content/features";
import { architecture, groupIntro, productLead } from "../content/product";
import { cueAttrs } from "../content/product-hypothesis";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

export function ProductPage() {
  return (
    <div className="grid gap-10">
      <header className="grid gap-3 text-base leading-7 text-foreground" {...cueAttrs("hero")}>
        {productLead.map((paragraph) => (
          <p key={paragraph}>{paragraph}</p>
        ))}
      </header>
      <div className="grid gap-10" {...cueAttrs("proof")}>
        {featureGroups.map((group) => (
          <section key={group} className="grid gap-4 border-t border-border/60 pt-6 first:border-0 first:pt-0" aria-labelledby={`product-${group}`}>
            <div className="grid gap-1.5">
              <h2 id={`product-${group}`} className="font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">{groupLabel[group]}</h2>
              <p className="text-sm text-[var(--sumi-muted)]">{groupIntro[group]}</p>
            </div>
            <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
              {features.filter((item) => item.group === group).map((item) => (
                <li key={item.key} className="grid content-between gap-3 border border-border bg-[var(--washi-card)] p-4">
                  <div className="grid gap-2">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                      <h3 className="text-base font-medium leading-snug">
                        <a href={item.path} className="underline-offset-4 hover:underline">{item.name}</a>
                      </h3>
                      <StatusBadge feature={item.key} />
                    </div>
                    <p className="text-sm text-[var(--sumi)]">{item.oneLiner}</p>
                    <p className="text-xs leading-5 text-[var(--sumi-muted)]">{item.statusNote}</p>
                  </div>
                  {item.prUrl ? (
                    <p className="border-t border-border/60 pt-2 font-mono text-xs">
                      <a href={item.prUrl} className="underline underline-offset-4">Pull request</a>
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="grid gap-4 border-t border-border/60 pt-6" aria-labelledby="product-architecture">
        <div className="grid gap-1.5">
          <h2 id="product-architecture" className="font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">{architecture.title}</h2>
          <p className="text-sm text-[var(--sumi-muted)]">{architecture.intro}</p>
        </div>
        <figure className="grid gap-4 border border-border bg-[var(--washi-card)] p-5">
          <div className="grid gap-2.5" aria-hidden="true">
            {architecture.flow.map((row) => (
              <div
                key={row.join("|")}
                className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center"
              >
                {row.map((node, index) => (
                  <span key={node} className="contents">
                    {index > 0 ? (
                      <span className="hidden text-center font-mono text-xs text-[var(--sumi-muted)] sm:inline">→</span>
                    ) : null}
                    <span className="border border-border bg-[var(--washi)] px-3 py-1.5 font-mono text-xs text-[var(--sumi)]">{node}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
          <ol className="grid gap-3 md:grid-cols-3">
            {architecture.steps.map((step, index) => (
              <li key={step.title} className="border border-border bg-[var(--washi)] p-4">
                <p className="font-mono text-xs font-semibold text-[var(--sumi)]">{index + 1}. {step.title}</p>
                <p className="mt-1.5 text-sm leading-6 text-[var(--sumi-muted)]">{step.body}</p>
              </li>
            ))}
          </ol>
          <figcaption className="font-mono text-xs text-[var(--sumi-muted)]">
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
