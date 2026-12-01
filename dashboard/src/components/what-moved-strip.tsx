import { CopyProofButton } from "@/components/copy-proof-button.tsx"
import type { Board } from "@/lib/aggregate.ts"
import { formatWhatMovedMarkdown } from "@/lib/proof-export.ts"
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
  moved: "text-[var(--surface-fg)]",
}

export function WhatMovedStrip({ board }: { board: Board }) {
  const signals = deriveWhatMoved(board)
  return (
    <section aria-label="What moved and confidence legend" data-surface="basalt" className="surface border border-[var(--surface-hair)]">
      <div className="grid divide-y divide-[var(--surface-hair)] md:grid-cols-3 md:divide-x md:divide-y-0">
        {signals.map((sig) => (
          <div key={sig.id} className="grid min-w-0 gap-1 px-4 py-3.5">
            <div className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)] items-center gap-2">
              <span className={`size-2 rounded-full ${DOT_CLASS[sig.tone]}`} aria-hidden="true" />
              <span className={`truncate font-heading text-sm font-semibold tabular-nums ${VALUE_CLASS[sig.tone]}`}>
                {sig.label}
              </span>
            </div>
            <span className="truncate pl-4 font-mono text-xs text-[var(--surface-muted)]">{sig.detail}</span>
          </div>
        ))}
      </div>
      <div className="grid gap-x-5 gap-y-1.5 border-t border-[var(--surface-hair)] bg-[var(--basalt-deep)] px-4 py-2 font-mono text-xs text-[var(--surface-muted)] lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-x-4 gap-y-1">
          {CONFIDENCE_LEGEND.map((item) => (
            <span key={item.tone} className="inline-grid grid-cols-[auto_auto_minmax(0,1fr)] items-center justify-start gap-1.5">
              <span className={`size-1.5 rounded-full ${DOT_CLASS[item.tone]}`} aria-hidden="true" />
              <span className="text-[var(--surface-fg)]">{item.label}</span>
              <span className="truncate">{item.detail}</span>
            </span>
          ))}
        </div>
        <span className="inline-grid grid-flow-col items-center justify-start gap-3">
          <span>100% same-account Cloudflare D1</span>
          <CopyProofButton format="Markdown" what="what moved" text={() => formatWhatMovedMarkdown(board)} />
        </span>
      </div>
    </section>
  )
}
