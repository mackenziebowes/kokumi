import { Bot, Check, Copy, FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { createBrowserBriefingIo } from "../adapters/browser-briefing-io";
import {
  compileAgentBriefing,
  estimateTokens,
  executeBriefingCopy,
  formatTokens,
  initialSelection,
  nextBriefingState,
  toggleLoadoutItem,
  type BriefingCopyState,
  type LoadoutSelection,
  type LoadoutSpec,
} from "../domain/doc-loadout";
import { LoadoutChipGroup } from "./doc-loadout-chips";

export function DocLoadoutStrip({
  spec,
  fallbackMarkdown,
}: {
  spec: LoadoutSpec;
  fallbackMarkdown: string;
}) {
  const [selection, setSelection] = useState<LoadoutSelection>(() => initialSelection(spec));
  const [copyState, setCopyState] = useState<BriefingCopyState>({ kind: "idle" });
  const [origin, setOrigin] = useState("https://kokumi.dev");

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (copyState.kind !== "copied" && copyState.kind !== "failed") return;
    const t = window.setTimeout(() => setCopyState((s) => nextBriefingState(s, { type: "RESET" })), 2400);
    return () => window.clearTimeout(t);
  }, [copyState.kind]);

  const previewTokens = formatTokens(
    estimateTokens(compileAgentBriefing({ spec, selection, markdown: fallbackMarkdown, origin })),
  );
  const mdPath = `${spec.path}.md`;

  async function onCopy() {
    if (copyState.kind === "fetching") return;
    setCopyState((s) => nextBriefingState(s, { type: "COPY_REQUESTED", now: Date.now() }));
    const ev = await executeBriefingCopy(createBrowserBriefingIo(), {
      spec,
      selection,
      fallbackMarkdown,
      origin,
    });
    setCopyState((s) => nextBriefingState(s, ev));
  }

  const label =
    copyState.kind === "fetching"
      ? "Fetching twin..."
      : copyState.kind === "copied"
        ? `${copyState.source === "live-md" ? "Copied" : "Copied offline"} · ${formatTokens(copyState.tokens)}`
        : copyState.kind === "failed"
          ? "Copy failed · open .md"
          : `Copy Agent Briefing · ${previewTokens}`;

  return (
    <section
      aria-label="Pre-flight loadout and agent briefing"
      className="grid gap-3 rounded-xl border border-border bg-[var(--washi-card)] p-4 text-sm"
    >
      <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_16.5rem] md:items-start">
        <LoadoutChipGroup
          items={spec.items}
          selection={selection}
          onToggle={(id) => setSelection((cur) => toggleLoadoutItem(cur, id))}
        />
        <button
          type="button"
          onClick={onCopy}
          disabled={copyState.kind === "fetching"}
          className="telemetry-num inline-flex min-h-8 w-full items-center justify-center gap-2 rounded-lg bg-[var(--basalt)] px-3 py-1.5 font-mono text-xs font-medium text-[var(--basalt-ink)] transition-colors hover:bg-[var(--basalt-elevated)] disabled:opacity-75 md:w-[16.5rem]"
        >
          {copyState.kind === "copied" ? (
            <Check className="size-3.5 text-[var(--band-verified)]" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5 text-[var(--band-verified)]" aria-hidden="true" />
          )}
          <span>{label}</span>
        </button>
      </div>

      <div className="grid gap-1.5 border-t border-border/70 pt-2.5 font-mono text-xs text-[var(--sumi-muted)] sm:grid-cols-2">
        <div className="min-w-0 break-words">
          <span className="font-semibold text-[var(--sumi)]">Scope:</span> {spec.scope.label}
        </div>
        <div className="min-w-0 break-words">
          <span className="font-semibold text-[var(--sumi)]">Done gate:</span> {spec.doneGate.command}
        </div>
      </div>

      <div className="grid gap-2 border-t border-border/70 pt-2.5 text-xs text-[var(--sumi-muted)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <span className="inline-flex items-center gap-2">
          <Bot className="size-3.5 text-[var(--band-verified-ink)]" aria-hidden="true" />
          <span>Markdown twin:</span>
          <a href={mdPath} className="inline-flex items-center gap-1 font-mono font-medium underline underline-offset-4">
            <FileText className="size-3.5" aria-hidden="true" />
            {mdPath}
          </a>
        </span>
        <span className="flex items-center gap-3 font-mono">
          <a href="/llms.txt" className="underline underline-offset-4">llms.txt</a>
          <a href="/demo" className="underline underline-offset-4">Live demo</a>
        </span>
      </div>

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {copyState.kind === "copied" ? "Agent briefing copied to clipboard" : copyState.kind === "failed" ? "Copy failed" : ""}
      </div>
    </section>
  );
}
