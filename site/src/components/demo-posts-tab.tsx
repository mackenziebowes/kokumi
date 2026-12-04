import type { DemoPostRow } from "../domain/demo-fixture";
import type { Checkpoint } from "../domain/demo-posts";

function Cell({ cp }: { cp: Checkpoint }) {
  switch (cp.state) {
    case "undated": return <span className="font-mono text-xs text-[var(--sumi-muted)]">Undated</span>;
    case "outside": return (
      <span className="inline-block border border-dashed border-border bg-[var(--washi)] px-2 py-0.5 font-mono text-xs text-[var(--sumi-muted)]">
        {cp.relation === "pending" ? `Pending ${cp.day.slice(5)}` : "Before 14d"}
      </span>
    );
    case "counted": {
      const tone = cp.people > 0 ? "border-[var(--band-human-ink)]/40 text-[var(--band-human-ink)]" : "border-border text-[var(--sumi)]";
      return (
        <span className={`inline-grid grid-cols-[auto_auto] items-baseline gap-1.5 border bg-[var(--washi)] px-2 py-0.5 font-mono text-xs ${tone}`}>
          <strong className="telemetry-num font-semibold">{cp.people}</strong>
          <span className="text-[var(--sumi-muted)]">{cp.day.slice(5)}</span>
        </span>
      );
    }
    default: throw new Error(`Bad cp: ${JSON.stringify(cp)}`);
  }
}

export function DemoPostsTab({ posts }: { posts: DemoPostRow[] }) {
  const th = "px-3 py-2 font-medium";
  return (
    <div className="grid min-w-0 gap-3 border border-border bg-[var(--washi-card)] p-4">
      <div className="grid gap-1 border-b border-border pb-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-baseline">
        <div className="grid gap-0.5">
          <h3 className="font-heading text-base font-semibold text-[var(--sumi)]">Day 1 / Day 7 / Day 30 post scorecards</h3>
          <p className="text-xs text-[var(--sumi-muted)]">Distinguishes 0-hit checkpoints inside the 14d span from outside or pending windows.</p>
        </div>
        <span className="font-mono text-xs text-[var(--sumi-muted)]">{posts.length} entries</span>
      </div>

      <ul className="grid gap-3 md:hidden">
        {posts.map((p) => (
          <li key={p.path} className="grid gap-2 border border-border bg-[var(--washi)] p-3 text-xs">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
              <div className="min-w-0">
                <div className="font-heading text-sm font-semibold text-[var(--sumi)]">{p.title}</div>
                <div className="truncate font-mono text-[var(--sumi-muted)]">{p.path}</div>
              </div>
              <span className="border border-border bg-[var(--washi-card)] px-2 py-0.5 font-mono text-[var(--sumi)]">{p.label}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[var(--sumi-muted)]">
              <span>Pub: <strong className="text-[var(--sumi)]">{p.publishedAt}</strong></span>
              <span>14d: <strong className="telemetry-num text-[var(--sumi)]">{p.people14d}</strong></span>
            </div>
            <div className="grid grid-cols-3 gap-2 border-t border-border/60 pt-2">
              {([["Day 1", p.day1], ["Day 7", p.day7], ["Day 30", p.day30]] as const).map(([lbl, cp]) => (
                <div key={lbl} className="grid gap-1">
                  <span className="font-mono text-[var(--sumi-muted)]">{lbl}</span>
                  <Cell cp={cp} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-border bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]">
            <tr>
              <th className={th}>Entry</th>
              <th className={th}>Label</th>
              <th className={th}>Published</th>
              <th className={th}>Day 1</th>
              <th className={th}>Day 7</th>
              <th className={th}>Day 30</th>
              <th className={`${th} text-right`}>14d</th>
            </tr>
          </thead>
          <tbody>
            {posts.map((p) => (
              <tr key={p.path} className="border-t border-border/60 align-top">
                <td className="px-3 py-2.5">
                  <div className="font-medium text-[var(--sumi)]">{p.title}</div>
                  <div className="font-mono text-xs text-[var(--sumi-muted)]">{p.path}</div>
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-[var(--sumi)]">{p.label}</td>
                <td className="px-3 py-2.5 font-mono text-xs text-[var(--sumi-muted)]">{p.publishedAt}</td>
                <td className="px-3 py-2.5"><Cell cp={p.day1} /></td>
                <td className="px-3 py-2.5"><Cell cp={p.day7} /></td>
                <td className="px-3 py-2.5"><Cell cp={p.day30} /></td>
                <td className="telemetry-num px-3 py-2.5 text-right font-mono text-xs font-semibold text-[var(--sumi)]">{p.people14d}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
