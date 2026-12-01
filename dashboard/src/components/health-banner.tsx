import type { Board } from "@/lib/aggregate.ts"
import { formatDay } from "@/lib/format.ts"
import { evaluateHealth, reasonText, type HealthAlert } from "@/lib/health-alert.ts"

// Exception-first: one calm line when all is well, a high-contrast block only on warn or alert.
export function HealthBanner({ board }: { board: Board }) {
  const health = evaluateHealth(board)
  if (health.state === "ok") return <CalmLine health={health} />

  const alert = health.state === "alert"
  return (
    <section
      data-surface="basalt"
      role={alert ? "alert" : "status"}
      aria-label={alert ? "Health alert" : "Health warning"}
      className="surface grid grid-cols-[4px_minmax(0,1fr)] border border-[var(--surface-hair)]"
    >
      <span aria-hidden="true" className={alert ? "bg-[var(--vermilion)]" : "bg-[var(--band-claimed)]"} />
      <div className="grid gap-2 px-4 py-3">
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
          <span
            className={`px-2 py-0.5 font-mono text-xs font-semibold ${
              alert ? "bg-[var(--vermilion)] text-[var(--vermilion-ink)]" : "bg-[var(--band-claimed)] text-[var(--basalt)]"
            }`}
          >
            {alert ? "Alert" : "Check"}
          </span>
          <h2 className="text-sm font-semibold">
            {alert ? "Collector needs attention now" : "Something to look at"}
          </h2>
        </div>
        <ul className="grid gap-1 text-sm text-[var(--surface-fg)]">
          {health.reasons.map((reason) => (
            <li key={`${reason.kind}-${"resource" in reason ? reason.resource : ""}`} className="grid grid-cols-[auto_minmax(0,1fr)] gap-2">
              <span aria-hidden="true" className="font-mono text-[var(--surface-muted)]">-</span>
              <span>{reasonText(reason, formatDay)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function CalmLine({ health }: { health: Extract<HealthAlert, { state: "ok" }> }) {
  return (
    <p
      role="status"
      aria-label="Health"
      className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-2 font-mono text-xs text-muted-foreground"
    >
      <span className="size-1.5 rounded-full bg-[var(--band-verified-ink)]" aria-hidden="true" />
      <span>
        Healthy. Canary {health.checked} of {health.checked}, busiest quota {health.topPct}%, no beacon drop.
      </span>
    </p>
  )
}
