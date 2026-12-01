import { Search } from "lucide-react";
import type { CodexAudience } from "../domain/reference-codex";

export interface CodexToolbarProps {
  query: string;
  audience: CodexAudience;
  matchedCount: number;
  totalCount: number;
  onQuery: (query: string) => void;
  onAudience: (audience: CodexAudience) => void;
}

export function CodexToolbar({
  query,
  audience,
  matchedCount,
  totalCount,
  onQuery,
  onAudience,
}: CodexToolbarProps) {
  return (
    <div className="grid gap-2.5 border border-border bg-[var(--washi-card)] p-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
      <label className="grid grid-cols-[1rem_minmax(0,1fr)_auto] items-center gap-2 border border-border bg-[var(--washi)] px-2.5 py-1.5 text-xs">
        <Search className="size-3.5 text-[var(--sumi-muted)]" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="Filter commands, routes, codes, or next move"
          aria-label="Filter reference codex"
          className="min-w-0 bg-transparent text-xs text-[var(--sumi)] placeholder:text-[var(--sumi-muted)] focus:outline-none"
        />
        <span className="telemetry-num font-mono text-xs text-[var(--sumi-muted)]">
          {matchedCount}/{totalCount}
        </span>
      </label>

      <div
        role="group"
        aria-label="Output mode"
        className="grid grid-cols-2 border border-border bg-[var(--washi)] p-0.5 font-mono text-xs"
      >
        {(["human", "agent"] as readonly CodexAudience[]).map((mode) => {
          const active = audience === mode;
          return (
            <button
              key={mode}
              type="button"
              aria-pressed={active}
              onClick={() => onAudience(mode)}
              className={
                active
                  ? "bg-[var(--basalt)] px-3 py-1 font-medium text-[var(--basalt-ink)] capitalize"
                  : "px-3 py-1 text-[var(--sumi-muted)] capitalize hover:text-[var(--sumi)]"
              }
            >
              {mode}
            </button>
          );
        })}
      </div>
    </div>
  );
}
