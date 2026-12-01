import { LedgerSection, QuarantineBox } from "@/components/agent-ledger-parts.tsx"
import type { AgentLedger } from "@/lib/agent-ledger.ts"

// Two ledgers that are never merged: an IP on the operator's published list, or only a name in the user agent.
export function AgentPanel({ ledger }: { ledger: AgentLedger }) {
  return (
    <div className="grid gap-4">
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
    </div>
  )
}
