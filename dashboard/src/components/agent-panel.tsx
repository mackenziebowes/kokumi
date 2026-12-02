import { LedgerSection, QuarantineBox } from "@/components/agent-ledger-parts.tsx"
import { CitationLedger } from "@/components/citation-ledger.tsx"
import { CopyProofButton } from "@/components/copy-proof-button.tsx"
import type { Board } from "@/lib/aggregate.ts"
import { formatSponsorAiMarkdown, proofJson } from "@/lib/proof-export.ts"

// Two ledgers that are never merged: an IP on the operator's published list, or only a name in the user agent.
export function AgentPanel({ board }: { board: Board }) {
  const ledger = board.agentLedger
  return (
    <div className="grid gap-4">
      <div className="grid grid-flow-col justify-end gap-2">
        <CopyProofButton format="Markdown" what="AI crawler proof" text={() => formatSponsorAiMarkdown(board)} />
        <CopyProofButton format="JSON" what="AI crawler proof" text={() => proofJson({ site: board.site, source: board.source, from: board.payloadFrom, to: board.payloadTo, ...ledger })} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <LedgerSection
          id="ledger-verified"
          title="IP-Verified (Published CIDR)"
          rule="The request IP was on the operator's published range list."
          tone="verified"
          ledger={ledger.verified}
        />
        <LedgerSection
          id="ledger-claimed"
          title="Claimed (User-Agent Only)"
          rule="The user agent named the crawler, and the IP was not on its list. Anyone can send this."
          tone="claimed"
          ledger={ledger.claimed}
        />
      </div>
      <QuarantineBox quarantine={ledger.quarantine} />
      <CitationLedger board={board} />
    </div>
  )
}
