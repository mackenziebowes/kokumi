import { eventAttrs } from "../ports/events";
import { aiTrafficLead, aiTrafficSections, type Run } from "../content/ai-traffic";
import { aiTrafficFaq, aiTrafficLinks, sampleIntro, sampleNote, sampleRows } from "../content/ai-traffic-more";
import { cueAttrs } from "../content/ai-traffic-hypothesis";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, index) => {
    if (typeof run === "string") return <span key={index}>{run}</span>;
    const goal = run.href === "/demo" ? eventAttrs({ name: "demo_open", label: "AI traffic proof" }) : {};
    return (
      <span key={index}>
        <a href={run.href} {...goal}>{run.text}</a>
        {run.feature ? <> <StatusBadge feature={run.feature} /></> : null}
      </span>
    );
  });
}

export function AiTrafficPage() {
  return (
    <div className="grid gap-8">
      <section {...cueAttrs("hero")}>
        <p><Runs runs={aiTrafficLead} /></p>
      </section>
      {aiTrafficSections.map((section) => (
        <section key={section.heading} className="grid gap-3">
          <h2 className="text-lg font-semibold">{section.heading}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={index}><Runs runs={paragraph} /></p>
          ))}
        </section>
      ))}
      <section {...cueAttrs("proof")} className="grid gap-3">
        <h2 className="text-lg font-semibold">One site, 14 days</h2>
        <p><Runs runs={sampleIntro} /></p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="py-2 pr-4 font-medium">What was stored</th>
                <th className="py-2 font-medium">Figure</th>
              </tr>
            </thead>
            <tbody>
              {sampleRows.map((row) => (
                <tr key={row.label} className="border-b border-border">
                  <td className="py-2 pr-4">{row.label}</td>
                  <td className="py-2">{row.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p><Runs runs={sampleNote} /></p>
      </section>
      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Related</h2>
        <ul className="grid gap-2">
          {aiTrafficLinks.map((link) => (
            <li key={link.href} className="flex flex-wrap items-center gap-2">
              <a href={link.href}>{link.text}</a>
              {link.feature ? <StatusBadge feature={link.feature} /> : null}
            </li>
          ))}
        </ul>
      </section>
      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Questions</h2>
        {aiTrafficFaq.map((item) => (
          <details key={item.q} className="border-b border-border py-2">
            <summary className="cursor-pointer font-medium">{item.q}</summary>
            <p className="mt-2 text-sm"><Runs runs={item.a} /></p>
          </details>
        ))}
      </section>
      <section {...cueAttrs("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
