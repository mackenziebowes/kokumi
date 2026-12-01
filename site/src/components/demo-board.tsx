import { useEffect, useReducer, useRef } from "react";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@ui-sdk/react/tabs";
import type { DemoSnapshot } from "../domain/demo-fixture";
import {
  demoBoardInitial,
  deriveDemoWhatMoved,
  formatDemoQuery,
  isDemoTab,
  parseDemoQuery,
  reduceDemoBoard,
  type DemoTab,
} from "../domain/demo-observatory";
import { DemoAgentsTab } from "./demo-agents-tab";
import { DemoBasaltConsole } from "./demo-basalt-console";
import { DemoJsonTab } from "./demo-json-tab";
import { DemoOverviewTab } from "./demo-overview-tab";
import { DemoPostsTab } from "./demo-posts-tab";
import { DemoPrivacyHealthTab } from "./demo-privacy-health-tab";
import { DemoWhatMoved } from "./demo-what-moved";

const TABS: { id: DemoTab; label: string }[] = [
  { id: "overview", label: "Overview" },
  { id: "agents", label: "Agents" },
  { id: "posts", label: "Posts" },
  { id: "privacy", label: "Privacy & Health" },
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
  const hydrated = useRef(false);

  useEffect(() => {
    const parsed = parseDemoQuery(window.location.search);
    if (parsed.windowDays) dispatch({ type: "setWindow", days: parsed.windowDays });
    if (parsed.tab) dispatch({ type: "setTab", tab: parsed.tab });
    hydrated.current = true;
  }, []);

  useEffect(() => {
    if (!hydrated.current) return;
    const nextSearch = formatDemoQuery(state);
    if (window.location.search !== nextSearch) {
      window.history.replaceState(null, "", `${window.location.pathname}${nextSearch}`);
    }
  }, [state.windowDays, state.tab]);

  const signals = deriveDemoWhatMoved(snapshot, state.windowDays);

  return (
    <div className="grid min-w-0 gap-6">
      <DemoBasaltConsole
        snapshot={snapshot}
        windowDays={state.windowDays}
        noiseMode={state.noiseMode}
        onWindowChange={(days) => dispatch({ type: "setWindow", days })}
        onNoiseModeChange={(mode) => dispatch({ type: "setNoiseMode", mode })}
        heroCue={heroCue}
        proofCue={proofCue}
      />

      <DemoWhatMoved signals={signals} />

      <Tabs
        value={state.tab}
        onValueChange={(next) => {
          if (isDemoTab(next)) dispatch({ type: "setTab", tab: next });
        }}
        className="grid min-w-0 gap-4"
      >
        <TabsList
          aria-label="Demo views"
          className="grid grid-cols-2 gap-1 border-b border-border pb-3 sm:grid-cols-5"
        >
          {TABS.map((t) => (
            <TabsTab
              key={t.id}
              value={t.id}
              className="border border-border bg-[var(--washi-card)] px-3 py-2 text-center font-mono text-xs font-medium text-[var(--sumi-muted)] transition-colors hover:bg-muted/70 hover:text-[var(--sumi)] data-[selected]:border-[var(--sumi)] data-[selected]:bg-[var(--sumi)] data-[selected]:text-[var(--washi)]"
            >
              {t.label}
            </TabsTab>
          ))}
        </TabsList>

        <TabsPanel value="overview" className="min-w-0">
          <DemoOverviewTab
            snapshot={snapshot}
            windowDays={state.windowDays}
            filter={state.filter}
            noiseMode={state.noiseMode}
            dispatch={dispatch}
          />
        </TabsPanel>
        <TabsPanel value="agents" className="min-w-0">
          <DemoAgentsTab agents={snapshot.agents} />
        </TabsPanel>
        <TabsPanel value="posts" className="min-w-0">
          <DemoPostsTab posts={snapshot.posts} />
        </TabsPanel>
        <TabsPanel value="privacy" className="min-w-0">
          <DemoPrivacyHealthTab snapshot={snapshot} windowDays={state.windowDays} />
        </TabsPanel>
        <TabsPanel value="json" className="min-w-0">
          <DemoJsonTab snapshot={snapshot} windowDays={state.windowDays} />
        </TabsPanel>
      </Tabs>
    </div>
  );
}
