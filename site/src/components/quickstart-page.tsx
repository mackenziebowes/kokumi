import { eventAttrs } from "../ports/events";
import { quickstartLead, quickstartSections, scriptSection, type Run } from "../content/quickstart";
import { cueAttrs } from "../content/quickstart-hypothesis";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

function Runs({ runs }: { runs: Run[] }) {
  return runs.map((run, index) => {
    if (typeof run === "string") return <span key={index}>{run}</span>;
    if (run.href) {
      const goal = run.href === "/deploy" ? eventAttrs({ name: "deploy_click", label: "Quickstart deploy" }) : {};
      return (
        <span key={index}>
          <a href={run.href} {...goal}>{run.text}</a>
          {run.feature ? <> <StatusBadge feature={run.feature} /></> : null}
        </span>
      );
    }
    return <code key={index} className="rounded bg-muted px-1 py-0.5 text-[0.92em]">{run.text}</code>;
  });
}

function Paragraphs({ paragraphs }: { paragraphs: Run[][] }) {
  return paragraphs.map((paragraph, index) => <p key={index}><Runs runs={paragraph} /></p>);
}

function Snippet({ code }: { code: string }) {
  return <pre className="overflow-x-auto rounded-md border border-border bg-muted p-3 text-[13px] leading-5"><code>{code}</code></pre>;
}

export function QuickstartPage() {
  return (
    <div className="grid gap-8">
      <section {...cueAttrs("hero")}>
        <p><Runs runs={quickstartLead} /></p>
      </section>
      <section {...cueAttrs("proof")} className="grid gap-3">
        <h2 className="text-lg font-semibold">{scriptSection.heading}</h2>
        <Paragraphs paragraphs={scriptSection.paragraphs.slice(0, 1)} />
        {scriptSection.code ? <Snippet code={scriptSection.code} /> : null}
        <Paragraphs paragraphs={scriptSection.paragraphs.slice(1)} />
      </section>
      {quickstartSections.map((section) => (
        <section key={section.heading} className="grid gap-3">
          <h2 className="text-lg font-semibold">{section.heading}</h2>
          {section.code ? (
            <>
              <Paragraphs paragraphs={section.paragraphs.slice(0, 1)} />
              <Snippet code={section.code} />
              <Paragraphs paragraphs={section.paragraphs.slice(1)} />
            </>
          ) : (
            <Paragraphs paragraphs={section.paragraphs} />
          )}
        </section>
      ))}
      <section {...cueAttrs("cta")}>
        <CtaBand />
      </section>
    </div>
  );
}
