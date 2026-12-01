import { Bot, FileText } from "lucide-react";
import type { LoadoutSpec } from "../domain/doc-loadout";

export function LoadoutMetaRows({ spec }: { spec: LoadoutSpec }) {
  const mdPath = `${spec.path}.md`;
  return (
    <>
      <div className="grid gap-x-8 gap-y-2 p-3.5 font-mono text-xs text-[var(--sumi-muted)] sm:grid-cols-2">
        <div className="grid min-w-0 gap-1 break-words">
          <span className="font-semibold text-[var(--sumi)]">Scope</span>
          <span>{spec.scope.label}</span>
        </div>
        <div className="grid min-w-0 gap-1 [overflow-wrap:anywhere]">
          <span className="font-semibold text-[var(--sumi)]">Done gate</span>
          <span>{spec.doneGate.command}</span>
        </div>
      </div>

      <div className="grid gap-2 p-3.5 text-xs text-[var(--sumi-muted)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          <Bot className="size-3.5 shrink-0 text-[var(--band-verified-ink)]" aria-hidden="true" />
          <span>Markdown twin:</span>
          <a href={mdPath} className="inline-flex min-w-0 items-center gap-1 break-all font-mono font-medium underline underline-offset-4">
            <FileText className="size-3.5 shrink-0" aria-hidden="true" />
            <span>{mdPath}</span>
          </a>
        </span>
        <span className="flex items-center gap-3 font-mono">
          <a href="/llms.txt" className="underline underline-offset-4">llms.txt</a>
          <a href="/demo" className="underline underline-offset-4">Live demo</a>
        </span>
      </div>
    </>
  );
}
