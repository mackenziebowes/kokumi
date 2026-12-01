import { Check, Copy } from "lucide-react";
import { docNodes } from "../content/docs-quest-data";
import { questPhase, questProgress, type QuestState } from "../domain/docs-quest";

export function QuestNavContent({
  currentPath,
  quest,
  copied,
  onCopyRemaining,
}: {
  currentPath: string;
  quest: QuestState;
  copied: boolean;
  onCopyRemaining: () => void;
}) {
  const questSteps = docNodes.filter((n) => n.kind === "quest");
  const codexSteps = docNodes.filter((n) => n.kind === "codex");
  const phase = questPhase(quest);
  const prog = questProgress(quest);
  const pipColor =
    phase === "complete"
      ? "bg-[var(--band-verified-ink)]"
      : phase === "in_progress"
        ? "bg-[var(--band-claimed-ink)]"
        : "bg-border";

  return (
    <div className="grid gap-4">
      <ul className="grid gap-1">
        {questSteps.map((node) => {
          const active = currentPath === node.path;
          return (
            <li key={node.path}>
              <a
                href={node.path}
                aria-current={active ? "page" : undefined}
                className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-sm no-underline transition-colors ${
                  active ? "bg-[var(--washi-card)] shadow-[inset_0_0_0_1px_var(--border)]" : "hover:bg-[var(--washi-card)]"
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className={`telemetry-num font-mono text-xs ${active ? "font-semibold text-[var(--band-human-ink)]" : "text-[var(--sumi-muted)]"}`}>
                    {String(node.step).padStart(2, "0")}
                  </span>
                  <span className={`truncate ${active ? "font-medium text-[var(--sumi)]" : "text-[var(--sumi-muted)]"}`}>
                    {node.title}
                  </span>
                </span>
                {node.path === "/docs/quickstart" ? (
                  <span title={`${prog.confirmed}/${prog.total} confirmed`} className={`size-2 shrink-0 rounded-full ${pipColor}`} />
                ) : null}
              </a>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-[var(--washi-hair)] pt-3">
        <ul className="grid gap-1">
          {codexSteps.map((node) => {
            const active = currentPath === node.path;
            return (
              <li key={node.path}>
                <a
                  href={node.path}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center justify-between rounded-lg px-2.5 py-2 text-sm no-underline transition-colors ${
                    active ? "bg-[var(--washi-card)] shadow-[inset_0_0_0_1px_var(--border)]" : "hover:bg-[var(--washi-card)]"
                  }`}
                >
                  <span className={active ? "font-medium text-[var(--sumi)]" : "text-[var(--sumi-muted)]"}>{node.title}</span>
                </a>
              </li>
            );
          })}
          <li>
            <a href="/docs" className="flex items-center rounded-lg px-2.5 py-2 text-sm no-underline hover:bg-[var(--washi-card)]">
              <span className="text-[var(--sumi-muted)]">All docs</span>
            </a>
          </li>
        </ul>
      </div>

      {phase !== "complete" ? (
        <button
          type="button"
          onClick={onCopyRemaining}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-[var(--washi-card)] px-3 py-2 font-mono text-xs text-[var(--sumi)] transition-colors hover:border-[var(--sumi-muted)]"
        >
          {copied ? <Check className="size-3.5 text-[var(--band-verified-ink)]" aria-hidden="true" /> : <Copy className="size-3.5 text-[var(--sumi-muted)]" aria-hidden="true" />}
          <span>{copied ? "Copied brief" : "Copy remaining for agent"}</span>
        </button>
      ) : null}
    </div>
  );
}
