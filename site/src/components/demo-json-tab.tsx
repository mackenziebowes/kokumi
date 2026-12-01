import { useEffect, useRef, useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import {
  buildDemoCliPayload,
  DEMO_CLI_TABS,
  type DemoCliCommandId,
} from "../domain/demo-cli-json";
import type { DemoSnapshot } from "../domain/demo-fixture";
import type { DemoWindowDays } from "../domain/demo-observatory";

export function DemoJsonTab({
  snapshot,
  windowDays,
}: {
  snapshot: DemoSnapshot;
  windowDays: DemoWindowDays;
}) {
  const [cmdId, setCmdId] = useState<DemoCliCommandId>("moved");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const active = buildDemoCliPayload(snapshot, windowDays, cmdId);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function copyPayload() {
    if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(active.json);
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section
      data-surface="basalt"
      className="surface-basalt relative min-w-0 border border-[var(--basalt-hair)] p-4 text-[var(--basalt-ink)] sm:p-5"
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      <div className="relative z-10 grid gap-4">
        <div
          className="grid grid-cols-2 gap-1 border border-[var(--basalt-hair)] bg-[oklch(0.14_0.009_258)] p-1 sm:grid-cols-4"
          role="group"
          aria-label="CLI subcommands"
        >
          {DEMO_CLI_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={cmdId === t.id}
              onClick={() => {
                setCmdId(t.id);
                setCopied(false);
              }}
              className={`px-3 py-1.5 font-mono text-xs font-medium transition-colors ${
                cmdId === t.id
                  ? "bg-[var(--washi)] text-[var(--sumi)]"
                  : "text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"
              }`}
            >
              kokumi {t.label}
            </button>
          ))}
        </div>

        <div className="grid gap-2 border-b border-[var(--basalt-hair)] pb-3 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto] lg:items-center">
          <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 font-mono text-xs text-[var(--band-verified)]">
            <Terminal className="size-3.5 shrink-0" aria-hidden="true" />
            <code className="truncate">{active.command}</code>
          </div>
          <span className="w-fit border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-2.5 py-1 font-mono text-xs text-[var(--basalt-muted)]">
            {active.budget}
          </span>
          <span
            className={`w-fit border px-2.5 py-1 font-mono text-xs ${
              active.exitCode === 0
                ? "border-[var(--band-verified)]/45 text-[var(--band-verified)]"
                : "border-[var(--band-claimed)]/45 text-[var(--band-claimed)]"
            }`}
          >
            {active.exitLabel}
          </span>
          <button
            type="button"
            onClick={copyPayload}
            className="inline-grid w-fit grid-cols-[auto_auto] items-center gap-1.5 border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-2.5 py-1 font-mono text-xs text-[var(--basalt-ink)] hover:border-[var(--band-claimed)]"
          >
            {copied ? (
              <Check className="size-3.5 text-[var(--band-verified)]" aria-hidden="true" />
            ) : (
              <Copy className="size-3.5" aria-hidden="true" />
            )}
            <span>{copied ? "Copied JSON" : "Copy JSON"}</span>
          </button>
        </div>

        <pre className="cmd-scroll max-h-[28rem] overflow-auto font-mono text-xs leading-relaxed text-[var(--basalt-ink)]">
          <code>{active.json}</code>
        </pre>
      </div>
    </section>
  );
}
