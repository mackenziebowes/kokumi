import { useEffect, useRef, useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { buildDemoCliJson, type DemoWindowDays } from "../domain/demo-observatory";
import type { DemoSnapshot } from "../domain/demo-fixture";

export function DemoJsonTab({
  snapshot,
  windowDays,
}: {
  snapshot: DemoSnapshot;
  windowDays: DemoWindowDays;
}) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | null>(null);
  const command = `kokumi report --window ${windowDays}d --format json`;
  const jsonText = buildDemoCliJson(snapshot, windowDays);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  function copyPayload() {
    if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(jsonText);
    setCopied(true);
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="surface-basalt relative min-w-0 overflow-hidden rounded-xl border border-[var(--basalt-hair)] p-4 text-[var(--basalt-ink)] sm:p-5">
      <div className="material-grain-basalt" aria-hidden="true" />
      <div className="relative z-10 grid gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--basalt-hair)] pb-3">
          <div className="flex min-w-0 items-center gap-2 font-mono text-xs text-[var(--band-verified)]">
            <Terminal className="size-3.5 shrink-0" aria-hidden="true" />
            <code className="truncate">{command}</code>
          </div>
          <button
            type="button"
            onClick={copyPayload}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--basalt-hair)] bg-[oklch(0.21_0.012_256)] px-2.5 py-1 font-mono text-xs text-[var(--basalt-ink)] hover:border-[oklch(0.73_0.115_76/45%)]"
          >
            {copied ? <Check className="size-3.5 text-[var(--band-verified)]" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
            <span>{copied ? "Copied JSON" : "Copy JSON"}</span>
          </button>
        </div>
        <pre className="cmd-scroll max-h-[28rem] overflow-auto font-mono text-xs leading-relaxed text-[oklch(0.88_0.011_84)]">
          <code>{jsonText}</code>
        </pre>
      </div>
    </div>
  );
}
