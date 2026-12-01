import { useState } from "react";
import type { DemoSnapshot } from "../domain/demo-fixture";
import type { CueSlot } from "../domain/page-hypothesis";
import { DemoAgentsTab, DemoOverviewTab, DemoPostsTab } from "./demo-tabs";

type DemoTab = "overview" | "agents" | "posts";

export function DemoBoard({
  snapshot,
  cue,
}: {
  snapshot: DemoSnapshot;
  cue: (slot: CueSlot) => Record<string, string>;
}) {
  const [windowDays, setWindowDays] = useState<7 | 14>(14);
  const [tab, setTab] = useState<DemoTab>("overview");
  const win = snapshot.windows[windowDays];

  return (
    <div className="grid gap-6">
      <div {...cue("hero")} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
        <span className="font-medium">
          Fixture demo (14-day <code className="rounded bg-muted px-1 py-0.5">mackenziebowes.com</code> sample, no token in browser)
        </span>
        <div className="flex items-center gap-1" role="group" aria-label="Window days">
          {([7, 14] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setWindowDays(d)}
              className={`rounded px-2.5 py-1 text-xs font-medium border ${windowDays === d ? "bg-foreground text-background border-foreground" : "bg-background border-border"}`}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      <div {...cue("proof")} className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: `People (${windowDays}d beacon)`, val: win.peopleTotal },
          { label: "Verified agents (14d edge)", val: snapshot.verifiedAgents14d },
          { label: "Claimed agents (14d edge)", val: snapshot.claimedAgents14d },
          { label: "Unconfirmed browsers (14d)", val: snapshot.unconfirmedBrowsers14d },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-lg border border-border p-3">
            <div className="text-xs text-muted-foreground">{kpi.label}</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums">{kpi.val.toLocaleString()}</div>
          </div>
        ))}
      </div>

      <div className="flex gap-2 border-b border-border pb-2" role="tablist">
        {(["overview", "agents", "posts"] as const).map((t) => (
          <button
            key={t}
            type="button"
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${tab === t ? "bg-muted text-foreground" : "text-muted-foreground"}`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "overview" ? <DemoOverviewTab win={win} /> : null}
      {tab === "agents" ? <DemoAgentsTab agents={snapshot.agents} /> : null}
      {tab === "posts" ? <DemoPostsTab posts={snapshot.posts} /> : null}
    </div>
  );
}
