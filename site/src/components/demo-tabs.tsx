import type { DemoAgentRow, DemoPostRow } from "../domain/demo-fixture";

export { DemoOverviewTab } from "./demo-overview-tab";

export function DemoAgentsTab({ agents }: { agents: DemoAgentRow[] }) {
  const maxTotal = Math.max(1, ...agents.map((a) => a.total));
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-[var(--washi-card)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-border bg-[var(--washi)] font-mono text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5 font-medium">Operator</th>
            <th className="px-4 py-2.5 font-medium">Product</th>
            <th className="px-4 py-2.5 font-medium">Confidence</th>
            <th className="px-4 py-2.5 text-right font-medium">14d Edge Hits</th>
          </tr>
        </thead>
        <tbody>
          {agents.map((a) => {
            const verified = a.band === "verified";
            const badgeTone = verified
              ? "border-[var(--band-verified-ink)]/35 bg-[oklch(0.69_0.105_162/10%)] text-[var(--band-verified-ink)]"
              : "border-[var(--band-claimed-ink)]/35 bg-[oklch(0.73_0.115_76/12%)] text-[var(--band-claimed-ink)]";
            const dotTone = verified ? "bg-[var(--band-verified-ink)]" : "bg-[var(--band-claimed-ink)]";
            return (
              <tr key={`${a.operator}-${a.product}-${a.band}`} className="border-t border-border/60">
                <td className="px-4 py-2.5 font-medium">{a.operator}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{a.product}</td>
                <td className="px-4 py-2.5">
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-xs font-medium ${badgeTone}`}>
                    <span className={`size-1.5 rounded-full ${dotTone}`} aria-hidden="true" />
                    {a.band}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <div className="inline-flex items-center gap-2.5">
                    <span className="hidden h-1.5 w-20 overflow-hidden rounded-full bg-border/60 sm:inline-block">
                      <span className={`block h-full rounded-full ${dotTone}`} style={{ width: `${Math.round((a.total / maxTotal) * 100)}%` }} />
                    </span>
                    <span className="telemetry-num font-mono font-semibold">{a.total.toLocaleString()}</span>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function DemoPostsTab({ posts }: { posts: DemoPostRow[] }) {
  const maxPeople = Math.max(1, ...posts.map((p) => p.people14d));
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-[var(--washi-card)]">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="border-b border-border bg-[var(--washi)] font-mono text-xs text-muted-foreground">
          <tr>
            <th className="px-4 py-2.5 font-medium">Post</th>
            <th className="px-4 py-2.5 font-medium">Type</th>
            <th className="px-4 py-2.5 font-medium">Published</th>
            <th className="px-4 py-2.5 text-right font-medium">14d People</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.path} className="border-t border-border/60">
              <td className="px-4 py-2.5">
                <div className="font-medium">{p.title}</div>
                <div className="font-mono text-xs text-muted-foreground">{p.path}</div>
              </td>
              <td className="px-4 py-2.5 font-mono text-xs">{p.label}</td>
              <td className="px-4 py-2.5 font-mono text-xs text-muted-foreground">{p.publishedAt}</td>
              <td className="px-4 py-2.5 text-right">
                <div className="inline-flex items-center gap-2.5">
                  <span className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-border/60 sm:inline-block">
                    <span className="block h-full rounded-full bg-[var(--band-human-ink)]" style={{ width: `${Math.round((p.people14d / maxPeople) * 100)}%` }} />
                  </span>
                  <span className="telemetry-num font-mono font-semibold">{p.people14d}</span>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
