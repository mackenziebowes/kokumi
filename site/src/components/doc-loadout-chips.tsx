import { Check } from "lucide-react";
import type { LoadoutItem, LoadoutSelection } from "../domain/doc-loadout";

export function LoadoutChipGroup({
  items,
  selection,
  onToggle,
}: {
  items: readonly LoadoutItem[];
  selection: LoadoutSelection;
  onToggle: (id: string) => void;
}) {
  return (
    <div className="grid gap-2" role="group" aria-label="Mark prerequisites you already have">
      <span className="font-mono text-xs text-[var(--sumi-muted)]">Already have:</span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
        {items.map((item) => {
          const have = selection[item.id] === "have";
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={have}
              onClick={() => onToggle(item.id)}
              className={`inline-flex min-h-8 w-full items-center justify-center gap-1.5 border px-2.5 py-1.5 text-center font-mono text-xs transition-colors ${
                have
                  ? "border-[var(--band-verified-ink)] bg-[oklch(0.97_0.02_150)] text-[var(--band-verified-ink)]"
                  : "border-border bg-[var(--washi)] text-[var(--sumi)] hover:border-[var(--sumi-muted)]"
              }`}
            >
              {have ? <Check className="size-3.5 shrink-0" aria-hidden="true" /> : null}
              <span className={have ? "truncate line-through" : "truncate"}>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
