import { eventAttrs } from "../ports/events";
import { quickstartLead, quickstartPath, quickstartSections, scriptSection, type Run } from "../content/quickstart";
import { cueAttrs } from "../content/quickstart-hypothesis";
import { CtaBand } from "./cta-band";
import { DocCode } from "./doc-code";
import { DocTwinBar } from "./doc-twin-bar";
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
    return (
      <code key={index} className="rounded border border-border/70 bg-[var(--washi-card)] px-1.5 py-0.5 font-mono text-[0.9em]">
        {run.text}
      </code>
    );
  });
}

function Paragraphs({ paragraphs }: { paragraphs: Run[][] }) {
  return paragraphs.map((paragraph, index) => (
    <p key={index} className="leading-7 text-foreground"><Runs runs={paragraph} /></p>
  ));
}

function AnchorHeading({ id, heading }: { id: string; heading: string }) {
  return (
    <h2 className="group flex items-center gap-2 text-xl font-semibold tracking-tight">
      <span>{heading}</span>
      <a
        href={`#${id}`}
        data-copy-anchor={id}
        aria-label={`Copy link to ${heading}`}
        className="font-mono text-sm font-normal no-underline"
      >
        <span className="text-[var(--sumi-muted)] transition-colors hover:text-[var(--band-human-ink)]">#</span>
      </a>
    </h2>
  );
}

export function QuickstartPage({ hideTwinBar = false }: { hideTwinBar?: boolean } = {}) {
  return (
    <div className="grid min-w-0 gap-8">
      <section {...cueAttrs("hero")} className="grid gap-4">
        <p className="text-base leading-7 text-muted-foreground"><Runs runs={quickstartLead} /></p>
        {hideTwinBar ? null : <DocTwinBar path={quickstartPath} />}
      </section>
      <section id={scriptSection.id} {...cueAttrs("proof")} className="grid min-w-0 scroll-mt-28 gap-3 lg:scroll-mt-20">
        <AnchorHeading id={scriptSection.id} heading={scriptSection.heading} />
        <Paragraphs paragraphs={scriptSection.paragraphs.slice(0, 1)} />
        {scriptSection.code ? (
          <DocCode
            lang="html"
            code={scriptSection.code}
            scope={scriptSection.scope}
            expectedSignal={scriptSection.expectedSignal}
            objectiveId="add-script"
          />
        ) : null}
        <Paragraphs paragraphs={scriptSection.paragraphs.slice(1)} />
      </section>
      {quickstartSections.map((section) => (
        <section
          key={section.id}
          id={section.id}
          className="grid min-w-0 scroll-mt-28 gap-3 border-t border-border/60 pt-6 lg:scroll-mt-20"
        >
          <AnchorHeading id={section.id} heading={section.heading} />
          {section.code ? (
            <>
              <Paragraphs paragraphs={section.paragraphs.slice(0, 1)} />
              <DocCode
                lang={section.code.trimStart().startsWith("{") ? "json" : "sh"}
                code={section.code}
                scope={section.scope}
                expectedSignal={section.expectedSignal}
                objectiveId={section.id === "name-the-page" ? "name-page" : undefined}
              />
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
