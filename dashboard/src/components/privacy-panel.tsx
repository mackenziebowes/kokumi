import { CopyProofButton } from "@/components/copy-proof-button.tsx"
import type { Board } from "@/lib/aggregate.ts"
import type { Feed, PrivacyReport, PrivacyRow } from "@/lib/feeds.ts"
import { formatPrivacyAuditMarkdown, proofJson } from "@/lib/proof-export.ts"

// Features the collector does not have yet. Named here so nobody reads their absence as an omission.
const NOT_BUILT = ["One dashboard across several sites", "Joining visits to conversions", "Public share links"]

export function PrivacyPanel({ privacy, board }: { privacy: Feed<PrivacyReport>; board: Pick<Board, "site" | "source"> }) {
  const source = board.source
  if (privacy.state === "unavailable") {
    return (
      <p className="dash-panel p-4 text-sm text-muted-foreground" role="status">
        The privacy contract did not load ({privacy.reason}). Run kokumi privacy --table against the collector to read it.
      </p>
    )
  }
  const { config, rows } = privacy.data
  const report = privacy.data
  return (
    <div className="grid gap-4">
      <div className="grid grid-flow-col justify-end gap-2">
        <CopyProofButton format="Markdown" what="privacy audit" text={() => formatPrivacyAuditMarkdown(report, board)} />
        <CopyProofButton format="JSON" what="privacy audit" text={() => proofJson({ site: board.site, source, ...report })} />
      </div>
      <div className="dash-tiles">
        <div className="dash-tile">
          <span className="dash-label">Raw IP opt-in</span>
          <span className="dash-tile-value text-2xl">{config.raw_ip_opt_in ? "On" : "Off"}</span>
          <span className="text-sm text-muted-foreground">
            {config.raw_ip_opt_in
              ? "RAW_IP_OPT_IN is set, so reader views keep the raw IP."
              : "RAW_IP_OPT_IN is unset. No table keeps a raw IP."}
          </span>
        </div>
        <div className="dash-tile">
          <span className="dash-label">Source</span>
          <span className="dash-tile-value text-2xl">{source === "live" ? "/api/v1/privacy" : "Fixture"}</span>
          <span className="text-sm text-muted-foreground">
            {source === "live" ? "Read from the collector just now." : "Bundled copy of the collector's rows with RAW_IP_OPT_IN unset."}
          </span>
        </div>
      </div>

      <div className="dash-panel hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <caption className="sr-only">What each table keeps and what it leaves out</caption>
          <thead className="bg-muted text-left">
            <tr>
              <th scope="col" className="w-44 px-3 py-2 font-medium">Table</th>
              <th scope="col" className="px-3 py-2 font-medium">Stored</th>
              <th scope="col" className="px-3 py-2 font-medium">Left out</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="border-t align-top">
                <th scope="row" className="px-3 py-2.5 text-left font-medium">{row.name}</th>
                <td className="px-3 py-2.5">{row.keeps}</td>
                <td className="px-3 py-2.5 text-muted-foreground">{row.omits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="grid gap-px border bg-[var(--border)] md:hidden" aria-label="What each table keeps and what it leaves out">
        {rows.map((row) => (
          <PrivacyCard key={row.name} row={row} />
        ))}
      </ul>

      <section aria-labelledby="not-built" className="grid gap-2 border border-dashed p-4">
        <h3 id="not-built" className="text-sm font-semibold">Not built yet</h3>
        <p className="text-sm text-muted-foreground">The collector has no route for these, so this board does not show them.</p>
        <ul className="grid gap-1 text-sm">
          {NOT_BUILT.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function PrivacyCard({ row }: { row: PrivacyRow }) {
  return (
    <li className="grid gap-2 bg-[var(--card)] p-3 text-sm">
      <span className="font-medium">{row.name}</span>
      <span className="grid gap-0.5">
        <span className="dash-label">Stored</span>
        <span>{row.keeps}</span>
      </span>
      <span className="grid gap-0.5">
        <span className="dash-label">Left out</span>
        <span className="text-muted-foreground">{row.omits}</span>
      </span>
    </li>
  )
}
