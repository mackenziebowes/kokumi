import type { Board } from "@/lib/aggregate.ts"
import { CONFIDENCE_LEGEND, deriveWhatMoved, type SignalTone } from "@/lib/what-moved.ts"

const DOT_CLASS: Record<SignalTone, string> = {
  human: "bg-[var(--band-human)]",
  verified: "bg-[var(--band-verified)]",
  claimed: "bg-[var(--band-claimed)]",
  moved: "bg-[var(--band-moved)]",
}

const VALUE_CLASS: Record<SignalTone, string> = {
  human: "text-[var(--band-human)]",
  verified: "text-[var(--band-verified)]",
  claimed: "text-[var(--band-claimed)]",
  moved: "text-[var(--basalt-ink)]",
}

export function WhatMovedStrip({ board }: { board: Board }) {
  const signals = deriveWhatMoved(board)
  return (
    <section aria-label="What moved and confidence legend" className="px-4 lg:px-6">
      <div className="overflow-hidden rounded-xl border border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] shadow-sm">
        <div className="grid divide-y divide-[var(--basalt-hair)] md:grid-cols-3 md:divide-x md:divide-y-0">
          {signals.map((sig) => (
            <div key={sig.id} className="flex min-w-0 flex-col gap-1 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className={`size-2 shrink-0 rounded-full ${DOT_CLASS[sig.tone]}`} aria-hidden="true" />
                <span className={`truncate font-[var(--font-heading)] text-sm font-semibold tabular-nums ${VALUE_CLASS[sig.tone]}`}>
                  {sig.label}
                </span>
              </div>
              <span className="truncate pl-4 font-mono text-xs text-[var(--basalt-muted)]">
                {sig.detail}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1.5 border-t border-[var(--basalt-hair)] bg-[oklch(0.14_0.008_258)] px-4 py-2 font-mono text-xs text-[var(--basalt-muted)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {CONFIDENCE_LEGEND.map((item) => (
              <span key={item.tone} className="inline-flex items-center gap-1.5">
                <span className={`size-1.5 rounded-full ${DOT_CLASS[item.tone]}`} aria-hidden="true" />
                <span className="text-[var(--basalt-ink)]">{item.label}</span>
                <span>{item.detail}</span>
              </span>
            ))}
          </div>
          <span>100% same-account Cloudflare D1</span>
        </div>
      </div>
    </section>
  )
}
