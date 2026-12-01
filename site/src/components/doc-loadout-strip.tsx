import { Check, Copy } from "lucide-react";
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
import { LoadoutMetaRows } from "./doc-loadout-meta";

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

  const actionText =
    copyState.kind === "fetching"
      ? "Fetching twin..."
      : copyState.kind === "copied"
        ? copyState.source === "live-md"
          ? "Copied briefing"
          : "Copied offline"
        : copyState.kind === "failed"
          ? "Copy failed"
          : "Copy Agent Briefing";

  const detailText =
    copyState.kind === "copied"
      ? formatTokens(copyState.tokens)
      : copyState.kind === "failed"
        ? "Open .md twin"
        : previewTokens;

  return (
    <section
      aria-label="Pre-flight loadout and agent briefing"
      className="grid divide-y divide-border/70 border border-border bg-[var(--washi-card)] text-sm"
    >
      <div className="p-3.5">
        <LoadoutChipGroup
          items={spec.items}
          selection={selection}
          onToggle={(id) => setSelection((cur) => toggleLoadoutItem(cur, id))}
        />
      </div>

      <div className="bg-[var(--washi)] p-3.5">
        <button
          type="button"
          onClick={onCopy}
          disabled={copyState.kind === "fetching"}
          className="telemetry-num inline-flex min-h-9 w-full items-center justify-center gap-2 border border-[var(--basalt-hair)] bg-[var(--basalt)] px-4 py-2 font-mono text-xs font-medium text-[var(--basalt-ink)] transition-colors hover:bg-[var(--basalt-elevated)] disabled:opacity-75"
        >
          {copyState.kind === "copied" ? (
            <Check className="size-3.5 text-[var(--band-verified)]" aria-hidden="true" />
          ) : (
            <Copy className="size-3.5 text-[var(--band-verified)]" aria-hidden="true" />
          )}
          <span>{actionText} · {detailText}</span>
        </button>
      </div>

      <LoadoutMetaRows spec={spec} />

      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {copyState.kind === "copied" ? "Agent briefing copied to clipboard" : copyState.kind === "failed" ? "Copy failed" : ""}
      </div>
    </section>
  );
}
