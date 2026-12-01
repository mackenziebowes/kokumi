import type { MovedSignal, MovedTone } from "../domain/demo-observatory";

const TONE_DOT: Record<MovedTone, string> = {
  moved: "bg-[var(--band-moved)]",
  human: "bg-[var(--band-human-ink)]",
  verified: "bg-[var(--band-verified-ink)]",
  claimed: "bg-[var(--band-claimed-ink)]",
};

const TONE_TEXT: Record<MovedTone, string> = {
  moved: "text-[var(--band-moved)]",
  human: "text-[var(--band-human-ink)]",
  verified: "text-[var(--band-verified-ink)]",
  claimed: "text-[var(--band-claimed-ink)]",
};

export function DemoWhatMoved({ signals }: { signals: MovedSignal[] }) {
  return (
    <section aria-label="What moved" className="grid min-w-0 gap-2.5">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-2">
        <h2 className="font-heading text-base font-semibold text-[var(--sumi)]">What moved</h2>
        <span className="font-mono text-xs text-[var(--sumi-muted)]">
          Completed UTC days only for median &amp; peak
        </span>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {signals.map((sig) => (
          <div
            key={sig.id}
            className="grid min-w-0 gap-1.5 border border-border bg-[var(--washi-card)] p-3.5"
          >
            <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 font-mono text-xs text-[var(--sumi-muted)]">
              <span className={`size-2 shrink-0 rounded-full ${TONE_DOT[sig.tone]}`} aria-hidden="true" />
              <span className="truncate">{sig.kicker}</span>
            </div>
            <div className={`truncate font-heading text-base font-semibold ${TONE_TEXT[sig.tone]}`} title={sig.label}>
              {sig.label}
            </div>
            <div className="font-mono text-xs text-[var(--sumi-muted)]">{sig.detail}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
