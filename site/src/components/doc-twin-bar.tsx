import { Bot, FileText } from "lucide-react";

export function DocTwinBar({ path }: { path: string }) {
  const mdPath = path === "/" ? "/index.md" : `${path}.md`;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-[var(--washi-card)] px-3.5 py-2.5 text-sm">
      <div className="flex flex-wrap items-center gap-2 text-muted-foreground">
        <Bot className="size-3.5 text-[var(--band-verified-ink)]" aria-hidden="true" />
        <span>Same content served cleanly for agents as raw Markdown:</span>
        <a href={mdPath} className="inline-flex items-center gap-1 font-mono font-medium underline underline-offset-4">
          <FileText className="size-3" aria-hidden="true" />
          {mdPath}
        </a>
      </div>
      <div className="flex items-center gap-3 font-mono">
        <a href="/llms.txt" className="underline underline-offset-4">llms.txt</a>
        <a href="/demo" className="underline underline-offset-4">Live demo</a>
      </div>
    </div>
  );
}
