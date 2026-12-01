import type { DemoAgentRow, DemoPostRow, DemoWindow } from "../domain/demo-fixture";

export function DemoOverviewTab({ win }: { win: DemoWindow }) {
  const maxPeople = Math.max(1, ...win.daily.map((d) => d.people));
  return (
    <div className="grid gap-6">
      <div className="rounded-lg border border-border p-4">
        <div className="mb-3 flex items-baseline justify-between text-sm">
          <span className="font-medium">Daily people ({win.since} to {win.until})</span>
          <span className="text-xs text-muted-foreground">Beacon runs in real browsers</span>
        </div>
        <div className="flex h-28 items-end gap-1.5">
          {win.daily.map((pt) => (
            <div key={pt.day} className="flex flex-1 flex-col items-center gap-1" title={`${pt.day}: ${pt.people}`}>
              <div className="w-full rounded-t bg-foreground/80" style={{ height: `${Math.max(4, Math.round((pt.people / maxPeople) * 96))}px` }} />
              <span className="text-[10px] text-muted-foreground">{pt.day.slice(8)}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-lg border border-border p-3">
          <h3 className="mb-2 text-sm font-semibold">Top pages</h3>
          <ul className="grid gap-1.5 text-sm">
            {win.topPages.map((row) => (
              <li key={row.label} className="flex justify-between gap-2">
                <code className="truncate text-xs">{row.label}</code>
                <span className="tabular-nums font-medium">{row.n}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-lg border border-border p-3">
          <h3 className="mb-2 text-sm font-semibold">Sources and tags</h3>
          <ul className="grid gap-1.5 text-sm">
            {win.topSources.map((row) => (
              <li key={row.label} className="flex justify-between gap-2">
                <span className="truncate">{row.label}</span>
                <span className="tabular-nums font-medium">{row.n}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export function DemoAgentsTab({ agents }: { agents: DemoAgentRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="px-3 py-2 font-medium">Operator</th>
            <th className="px-3 py-2 font-medium">Product</th>
            <th className="px-3 py-2 font-medium">Band</th>
            <th className="px-3 py-2 text-right font-medium">14d Edge Hits</th>
          </tr>
        </thead>
        <tbody>
          {agents.map((a) => (
            <tr key={`${a.operator}-${a.product}-${a.band}`} className="border-t border-border/60">
              <td className="px-3 py-2">{a.operator}</td>
              <td className="px-3 py-2 font-mono text-xs">{a.product}</td>
              <td className="px-3 py-2">{a.band}</td>
              <td className="px-3 py-2 text-right tabular-nums">{a.total.toLocaleString()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DemoPostsTab({ posts }: { posts: DemoPostRow[] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-border">
      <table className="w-full border-collapse text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            <th className="px-3 py-2 font-medium">Title</th>
            <th className="px-3 py-2 font-medium">Kind</th>
            <th className="px-3 py-2 font-medium">Published</th>
            <th className="px-3 py-2 text-right font-medium">14d People</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((p) => (
            <tr key={p.path} className="border-t border-border/60">
              <td className="px-3 py-2">{p.title}</td>
              <td className="px-3 py-2">{p.label}</td>
              <td className="px-3 py-2 font-mono text-xs">{p.publishedAt}</td>
              <td className="px-3 py-2 text-right tabular-nums">{p.people14d}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
