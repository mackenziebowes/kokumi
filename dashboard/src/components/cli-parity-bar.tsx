import { Fragment } from "react"

import { CopyProofButton } from "@/components/copy-proof-button.tsx"
import type { CliParity } from "@/lib/cli-parity.ts"

// The same question, asked from a terminal. Follows days, view and filter.
export function CliParityBar({ parity }: { parity: CliParity }) {
  return (
    <footer
      data-surface="basalt"
      aria-label="Same view in the kokumi CLI"
      className="surface sticky bottom-0 z-10 border-t border-[var(--surface-hair)]"
    >
      <div className="mx-auto grid max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-2 md:px-6">
        <code className="min-w-0 font-mono text-xs text-[var(--surface-fg)]">
          <span aria-hidden="true" className="text-[var(--surface-muted)]">$ </span>
          {groups(parity.command).map((g, i) => (
            <Fragment key={i}>
              {i ? " " : ""}
              <span className="whitespace-nowrap">{g}</span>
            </Fragment>
          ))}
        </code>
        <CopyProofButton what="CLI command" text={() => parity.command} />
        {parity.note ? (
          <span className="col-span-2 font-mono text-xs text-[var(--surface-muted)]">{parity.note}.</span>
        ) : null}
      </div>
    </footer>
  )
}

// "--since 2026-11-25" stays on one line; lines break only between a flag pair and the next word.
function groups(command: string): string[] {
  const out: string[] = []
  for (const word of command.split(" ")) {
    const last = out.at(-1)
    if (last?.startsWith("--") && !last.includes(" ") && !word.startsWith("--")) out[out.length - 1] = `${last} ${word}`
    else out.push(word)
  }
  return out
}
