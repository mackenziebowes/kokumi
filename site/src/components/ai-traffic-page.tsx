import { eventAttrs } from "../ports/events";
import { aiTrafficLead, aiTrafficSections, type Run } from "../content/ai-traffic";
import { aiTrafficFaq, aiTrafficLinks, sampleIntro, sampleNote, sampleRows } from "../content/ai-traffic-more";
import { cueAttrs } from "../content/ai-traffic-hypothesis";
import { CtaBand } from "./cta-band";
import { FaqList } from "./faq-list";
import { StatusBadge } from "./status-badge";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, index) => {
    if (typeof run === "string") return <span key={index}>{run}</span>;
    const goal = run.href === "/demo" ? eventAttrs({ name: "demo_open", label: "AI traffic proof" }) : {};
    return (
      <span key={index}>
        <a href={run.href} className="underline underline-offset-4" {...goal}>{run.text}</a>
        {run.feature ? <> <StatusBadge feature={run.feature} /></> : null}
      </span>
    );
  });
}

export function AiTrafficPage() {
  return (
    <div className="grid gap-10">
      <section className="grid gap-4" {...cueAttrs("hero")}>
        <p className="text-base leading-7 text-foreground"><Runs runs={aiTrafficLead} /></p>
        <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {sampleRows.slice(0, 4).map((row) => (
            <div key={row.label} className="grid gap-1 border border-border bg-[var(--washi-card)] p-3.5">
              <dt className="font-mono text-xs text-[var(--sumi-muted)]">{row.label}</dt>
              <dd className="telemetry-num font-heading text-base font-semibold text-[var(--sumi)]">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      {aiTrafficSections.map((section) => (
        <section key={section.heading} className="grid gap-3 border-t border-border/60 pt-6">
          <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">{section.heading}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index} className="leading-7 text-foreground"><Runs runs={paragraph} /></p>
          ))}
        </section>
      ))}

      <section {...cueAttrs("proof")} className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">One site, 14 days</h2>
        <p className="leading-7 text-foreground"><Runs runs={sampleIntro} /></p>
        <div className="overflow-x-auto border border-border bg-[var(--washi-card)]">
          <table className="w-full border-collapse text-left text-sm">
            <thead className="bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]">
              <tr className="border-b border-border">
                <th className="px-4 py-2.5 font-medium">What was stored</th>
                <th className="px-4 py-2.5 font-medium">Figure</th>
              </tr>
            </thead>
            <tbody>
              {sampleRows.map((row) => (
                <tr key={row.label} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-2.5">{row.label}</td>
                  <td className="telemetry-num px-4 py-2.5 font-mono text-xs">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-sm text-[var(--sumi-muted)]"><Runs runs={sampleNote} /></p>
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">Related</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {aiTrafficLinks.map((link) => (
            <li key={link.href} className="flex flex-wrap items-center gap-2 border border-border bg-[var(--washi-card)] px-3.5 py-2.5 text-sm">
              <a href={link.href} className="underline underline-offset-4">{link.text}</a>
              {link.feature ? <StatusBadge feature={link.feature} /> : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="grid gap-3 border-t border-border/60 pt-6">
        <h2 className="font-heading text-xl font-semibold text-[var(--sumi)]">Questions</h2>
        <FaqList items={aiTrafficFaq.map((item) => ({ q: item.q, a: <Runs runs={item.a} /> }))} />
      </section>

      <section {...cueAttrs("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
