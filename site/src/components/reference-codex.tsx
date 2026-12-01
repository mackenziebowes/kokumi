import { useEffect, useState } from "react";
import {
  codexInitial,
  filterCodexEntries,
  reduceCodex,
  type CodexGroup,
} from "../domain/reference-codex";
import { CodexEntryCard } from "./codex-entry-card";
import { CodexToolbar } from "./codex-toolbar";

export function ReferenceCodex({ groups }: { groups: readonly CodexGroup[] }) {
  const [state, setState] = useState(() => codexInitial(groups));

  const [pendingScrollId, setPendingScrollId] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      if (window.location.hash) {
        setState((cur) => reduceCodex(cur, { type: "sync_hash", hash: window.location.hash }, groups));
      }
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [groups]);

  useEffect(() => {
    if (!pendingScrollId) return;
    document.getElementById(pendingScrollId)?.scrollIntoView({ behavior: "smooth", block: "start" });
    setPendingScrollId(null);
  }, [pendingScrollId, state.expandedId, state.query]);

  const jumpTo = (id: string) => {
    setState((cur) => reduceCodex(cur, { type: "jump", id }, groups));
    window.history.replaceState(null, "", `#${id}`);
    setPendingScrollId(id);
  };

  const totalCount = groups.reduce((sum, g) => sum + g.entries.length, 0);
  const shownGroups = groups.map((group) => ({
    group,
    entries: filterCodexEntries(group.entries, state.query),
  }));
  const matchedCount = shownGroups.reduce((sum, item) => sum + item.entries.length, 0);

  return (
    <div className="grid min-w-0 gap-6">
      <CodexToolbar
        query={state.query}
        audience={state.audience}
        matchedCount={matchedCount}
        totalCount={totalCount}
        onQuery={(query) => setState((cur) => reduceCodex(cur, { type: "set_query", query }, groups))}
        onAudience={(audience) => setState((cur) => reduceCodex(cur, { type: "set_audience", audience }, groups))}
      />

      {shownGroups.map(({ group, entries }) => (
        <section
          key={group.id}
          id={group.id}
          className="grid min-w-0 scroll-mt-28 gap-3 border-t border-border/60 pt-6 lg:scroll-mt-20"
        >
          <h2 className="group flex items-center gap-2 text-xl font-semibold tracking-tight">
            <span>{group.heading}</span>
            <a
              href={`#${group.id}`}
              data-copy-anchor={group.id}
              aria-label={`Copy link to ${group.heading}`}
              className="font-mono text-sm font-normal no-underline"
            >
              <span className="text-[var(--sumi-muted)] transition-colors hover:text-[var(--band-human-ink)]">#</span>
            </a>
          </h2>
          {group.intro ? <p className="leading-7 text-foreground">{group.intro}</p> : null}
          {entries.length ? (
            <div className="grid gap-2">
              {entries.map((entry) => (
                <CodexEntryCard
                  key={entry.id}
                  entry={entry}
                  audience={state.audience}
                  expanded={state.expandedId === entry.id}
                  onToggle={(id) => setState((cur) => reduceCodex(cur, { type: "toggle", id }, groups))}
                  onJump={jumpTo}
                />
              ))}
            </div>
          ) : (
            <p className="border border-border/70 bg-[var(--washi-card)] px-4 py-3 text-xs text-[var(--sumi-muted)]">
              No entries in {group.heading} match "{state.query}".
            </p>
          )}
        </section>
      ))}
    </div>
  );
}
