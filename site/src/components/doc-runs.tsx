import type { CopyRun } from "../domain/doc-page";
import { eventAttrs } from "../ports/events";
import { StatusBadge } from "./status-badge";

/**
 * Renders inline documentation copy runs (plain text, tracked links, badges, and inline code).
 */
export function DocRuns({ runs }: { runs: CopyRun[] }) {
  return runs.map((run, i) => {
    if (typeof run === "string") return <span key={i}>{run}</span>;
    if (run.href) {
      const attrs = run.href === "/deploy" ? eventAttrs({ name: "deploy_click", label: "Doc deploy link" }) : {};
      return (
        <span key={i}>
          <a href={run.href} className="underline underline-offset-4" {...attrs}>{run.text}</a>
          {run.feature ? <> <StatusBadge feature={run.feature} /></> : null}
        </span>
      );
    }
    if (run.code) {
      return (
        <code key={i} className="border border-border/70 bg-[var(--washi-card)] px-1.5 py-0.5 font-mono text-[0.88em]">
          {run.text}
        </code>
      );
    }
    return <span key={i}>{run.text}</span>;
  });
}
