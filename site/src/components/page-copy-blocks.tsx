import type { PageCopy } from "../domain/page-copy";
import { DocCode } from "./doc-code";

export function PageCopyBlocks({ copy, hideLead = false }: { copy: PageCopy; hideLead?: boolean }) {
  return (
    <div className="grid gap-8">
      {!hideLead ? <p className="text-base leading-7 text-foreground">{copy.lead}</p> : null}
      {copy.sections.map((section) => (
        <section key={section.heading} className="grid gap-4 border-t border-border pt-6">
          <h2 className="font-heading text-xl font-semibold tracking-tight text-foreground">
            {section.heading}
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">{section.body}</p>
          {section.bullets?.length ? (
            <ul className="grid gap-2 border border-border bg-washi-card p-4 text-sm leading-6 text-foreground">
              {section.bullets.map((item) => (
                <li key={item} className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-2.5">
                  <span className="size-1.5 shrink-0 bg-[var(--sumi-muted)]" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : null}
          {section.code ? <DocCode lang={section.code.lang} code={section.code.snippet} /> : null}
        </section>
      ))}
    </div>
  );
}
