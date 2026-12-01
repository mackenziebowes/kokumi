import { useEffect, useReducer } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type { DemoSnapshot } from "../domain/demo-fixture";
import { demoBoardInitial, parseDemoQuery, reduceDemoBoard, type DemoTab } from "../domain/demo-observatory";
import { DemoBasaltConsole } from "./demo-basalt-console";
import { DemoJsonTab } from "./demo-json-tab";
import { DemoAgentsTab, DemoOverviewTab, DemoPostsTab } from "./demo-tabs";

const TABS: { id: DemoTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "agents", label: "Agents" },
  { id: "posts", label: "Posts" },
  { id: "json", label: "CLI JSON" },
];

export function DemoBoard({
  snapshot,
  heroCue = {},
  proofCue = {},
}: {
  snapshot: DemoSnapshot;
  heroCue?: Record<string, string>;
  proofCue?: Record<string, string>;
}) {
  const [state, dispatch] = useReducer(reduceDemoBoard, demoBoardInitial);
  const win = snapshot.windows[state.windowDays];

  useEffect(() => {
    const parsed = parseDemoQuery(window.location.search);
    if (parsed.windowDays) dispatch({ type: "setWindow", days: parsed.windowDays });
    if (parsed.tab) dispatch({ type: "setTab", tab: parsed.tab });
  }, []);

  const kpis = [
    { label: `People (${state.windowDays}d beacon)`, val: win.peopleTotal, dot: "bg-[var(--band-human)]", accent: "text-[var(--band-human)]" },
    { label: "Verified AI agents (14d)", val: snapshot.verifiedAgents14d, dot: "bg-[var(--band-verified)]", accent: "text-[var(--band-verified)]" },
    { label: "Claimed AI agents (14d)", val: snapshot.claimedAgents14d, dot: "bg-[var(--band-claimed)]", accent: "text-[var(--band-claimed)]" },
    { label: "Unconfirmed browsers (14d)", val: snapshot.unconfirmedBrowsers14d, dot: "bg-[var(--basalt-muted)]", accent: "text-[var(--basalt-ink)]" },
  ];

  return (
    <div className="grid min-w-0 gap-6">
      <DemoBasaltConsole
        windowDays={state.windowDays}
        kpis={kpis}
        onWindowChange={(days) => dispatch({ type: "setWindow", days })}
        heroCue={heroCue}
        proofCue={proofCue}
      />

      <Tabs
        value={state.tab}
        onValueChange={(next) => {
          if (next === "overview" || next === "agents" || next === "posts" || next === "json") {
            dispatch({ type: "setTab", tab: next });
          }
        }}
        className="grid min-w-0 gap-4"
      >
        <TabsList aria-label="Demo views" className="flex flex-wrap gap-1 border-b border-border pb-3 sm:gap-1.5">
          {TABS.map((t) => (
            <TabsTab
              key={t.id}
              value={t.id}
              className="rounded-lg border border-transparent px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground data-[selected]:border-border data-[selected]:bg-[var(--sumi)] data-[selected]:text-[var(--washi)] sm:px-3.5 sm:text-sm"
            >
              {t.label}
            </TabsTab>
          ))}
        </TabsList>

        <TabsPanel value="overview" className="min-w-0">
          <DemoOverviewTab win={win} />
        </TabsPanel>
        <TabsPanel value="agents" className="min-w-0">
          <DemoAgentsTab agents={snapshot.agents} />
        </TabsPanel>
        <TabsPanel value="posts" className="min-w-0">
          <DemoPostsTab posts={snapshot.posts} />
        </TabsPanel>
        <TabsPanel value="json" className="min-w-0">
          <DemoJsonTab snapshot={snapshot} windowDays={state.windowDays} />
        </TabsPanel>
      </Tabs>
    </div>
  );
}
