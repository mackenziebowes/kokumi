import { Check, Copy, Terminal } from "lucide-react";
import { scopeBadge, type CommandScope, type ExpectedSignal } from "../domain/doc-code";

export interface DocCodeProps {
  lang: string;
  code: string;
  scope?: CommandScope;
  placeholders?: string[];
  expectedSignal?: ExpectedSignal;
  objectiveId?: string;
}

const TONE_CLASS = {
  verified: "border-[oklch(0.74_0.105_162/40%)] bg-[oklch(0.74_0.105_162/10%)] text-[var(--band-verified)]",
  claimed: "border-[oklch(0.73_0.115_76/40%)] bg-[oklch(0.73_0.115_76/10%)] text-[var(--band-claimed)]",
  human: "border-[oklch(0.72_0.065_245/40%)] bg-[oklch(0.72_0.065_245/10%)] text-[var(--band-human)]",
} as const;

export function DocCode({ lang, code, scope, placeholders, expectedSignal, objectiveId }: DocCodeProps) {
  const clean = code.trimEnd();
  const badge = scope ? scopeBadge(scope) : null;

  return (
    <div
      data-copy-block
      data-copy-state="idle"
      className="surface-basalt relative min-w-0 overflow-hidden border border-[var(--basalt-hair)] text-[var(--basalt-ink)] transition-colors data-[copy-state=confirmed]:border-[oklch(0.74_0.105_162/75%)] data-[copy-state=staged]:border-[oklch(0.74_0.105_162/35%)] data-[copy-state=failed]:border-[oklch(0.53_0.155_29/75%)]"
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      <div className="relative z-10 grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 border-b border-[var(--basalt-hair)] px-4 py-2.5 font-mono text-xs text-[var(--basalt-muted)]">
        <span className="inline-flex items-center gap-2 uppercase">
          <Terminal className="size-3.5 shrink-0 text-[var(--band-verified)]" aria-hidden="true" />
          <span>{lang}</span>
        </span>
        <div>
          {badge ? (
            <span className={`inline-block border px-1.5 py-0.5 text-xs font-medium tracking-wider ${TONE_CLASS[badge.tone]}`}>
              {badge.label}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          data-copy-code={clean}
          data-copy-state="idle"
          data-objective-id={objectiveId}
          aria-label={`Copy ${lang} snippet`}
          className="group inline-flex min-w-[5.25rem] items-center justify-center gap-1.5 border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-2.5 py-1 text-xs text-[var(--basalt-ink)] transition-colors hover:border-[oklch(0.73_0.115_76/45%)] data-[copy-state=confirmed]:border-[oklch(0.74_0.105_162/70%)] data-[copy-state=staged]:border-[oklch(0.74_0.105_162/35%)]"
        >
          <Copy className="size-3.5 group-data-[copy-state=confirmed]:hidden group-data-[copy-state=staged]:hidden" aria-hidden="true" />
          <Check className="hidden size-3.5 text-[var(--band-verified)] group-data-[copy-state=confirmed]:block group-data-[copy-state=staged]:block" aria-hidden="true" />
          <span data-copy-label>Copy</span>
        </button>
      </div>
      {placeholders?.length ? (
        <div className="relative z-10 grid grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-3 border-b border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-4 py-2.5 font-mono text-xs text-[var(--basalt-muted)]">
          <span className="tracking-wider uppercase">Vars</span>
          <div className="flex flex-wrap items-center gap-1.5">
            {placeholders.map((v) => (
              <code key={v} className="border border-[var(--basalt-hair)] bg-[var(--basalt)] px-1.5 py-0.5 text-[var(--basalt-ink)]">
                {v}
              </code>
            ))}
          </div>
        </div>
      ) : null}
      <pre className="cmd-scroll relative z-10 overflow-x-auto px-4 py-3.5 font-mono text-sm leading-6 text-[var(--basalt-ink)]">
        <code>{clean}</code>
      </pre>
      {expectedSignal ? (
        <div className="telemetry-num relative z-10 grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-3 border-t border-[var(--basalt-hair)] bg-[var(--basalt)] px-4 py-2.5 font-mono text-xs">
          <span className="inline-flex items-center gap-1.5 tracking-wider text-[var(--basalt-muted)] uppercase">
            <span className="inline-block size-2 rounded-full bg-[var(--band-verified)]" aria-hidden="true" />
            <span>Expect</span>
          </span>
          <span className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <span className="font-medium text-[var(--band-verified)]">{expectedSignal.code}</span>
            <span className="text-[var(--basalt-ink)]">{expectedSignal.proof}</span>
          </span>
        </div>
      ) : null}
    </div>
  );
}
