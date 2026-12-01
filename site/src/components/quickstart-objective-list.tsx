import { Check } from "lucide-react";
import { quickstartObjectives } from "../content/docs-quest-data";
import type { ObjectiveId, QuestState } from "../domain/docs-quest";

export function QuickstartObjectiveList({
  state,
  onToggle,
}: {
  state: QuestState;
  onToggle: (id: ObjectiveId) => void;
}) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {quickstartObjectives.map((obj) => {
        const st = state.objectives[obj.id];
        const isConfirmed = st.kind === "confirmed";
        const isStaged = st.kind === "staged";
        return (
          <li key={obj.id}>
            <button
              type="button"
              aria-pressed={isConfirmed}
              onClick={() => onToggle(obj.id)}
              className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-sm transition-colors ${
                isConfirmed
                  ? "border-[var(--band-verified-ink)] bg-[oklch(0.97_0.02_150)]"
                  : isStaged
                    ? "border-[var(--band-claimed-ink)] bg-[var(--washi)]"
                    : "border-border bg-[var(--washi)] hover:border-[var(--sumi-muted)]"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className={`inline-flex size-4 shrink-0 items-center justify-center rounded border ${
                    isConfirmed
                      ? "border-[var(--band-verified-ink)] bg-[var(--band-verified-ink)] text-white"
                      : isStaged
                        ? "border-[var(--band-claimed-ink)]"
                        : "border-[var(--sumi-muted)]"
                  }`}
                  aria-hidden="true"
                >
                  {isConfirmed ? <Check className="size-3" /> : isStaged ? <span className="size-1.5 rounded-full bg-[var(--band-claimed-ink)]" /> : null}
                </span>
                <span className={`truncate ${isConfirmed ? "text-[var(--sumi-muted)] line-through" : "text-[var(--sumi)]"}`}>
                  {obj.label}
                </span>
              </span>
              {isStaged ? (
                <span className="shrink-0 font-mono text-xs text-[var(--band-claimed-ink)]">staged</span>
              ) : isConfirmed ? (
                <span className="shrink-0 font-mono text-xs text-[var(--band-verified-ink)]">done</span>
              ) : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
