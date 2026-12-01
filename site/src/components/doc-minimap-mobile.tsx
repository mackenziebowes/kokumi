import { ChevronDown } from "lucide-react";
import type { RefObject } from "react";
import type { MinimapEvent, MinimapSection } from "../domain/doc-minimap";

export function MobileMinimapBar({
  rootRef,
  sections,
  active,
  activeId,
  drawerOpen,
  progress,
  dispatch,
}: {
  rootRef: RefObject<HTMLDivElement | null>;
  sections: readonly MinimapSection[];
  active: MinimapSection;
  activeId: string;
  drawerOpen: boolean;
  progress: number;
  dispatch: (e: MinimapEvent) => void;
}) {
  const pos = `${String(active.index).padStart(2, "0")}/${String(sections.length).padStart(2, "0")}`;
  return (
    <div
      ref={rootRef}
      className="sticky top-14 z-30 border-b border-border bg-[oklch(0.962_0.009_84/94%)] backdrop-blur-md lg:hidden"
    >
      <button
        type="button"
        aria-expanded={drawerOpen}
        aria-controls="doc-minimap-sheet"
        onClick={() => dispatch({ type: "toggle_drawer" })}
        className="flex h-11 w-full items-center justify-between gap-3 px-4 text-left text-sm"
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <span className="telemetry-num shrink-0 font-mono text-xs font-medium text-[var(--band-human-ink)]">{pos}</span>
          <span className="truncate font-medium text-[var(--sumi)]">{active.heading}</span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 text-[var(--sumi-muted)] transition-transform ${drawerOpen ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>
      <div className="h-[2px] w-full bg-[var(--washi-hair)]" aria-hidden="true">
        <div className="h-full bg-[var(--band-human-ink)] transition-[width] duration-150" style={{ width: `${progress}%` }} />
      </div>
      {drawerOpen ? (
        <nav id="doc-minimap-sheet" aria-label="Section map" className="overflow-hidden border-t border-border bg-[var(--washi-card)] px-4 py-2">
          <ul className="grid min-w-0 gap-1">
            {sections.map((s) => {
              const isActive = s.id === activeId;
              return (
                <li key={s.id} className="min-w-0">
                  <a
                    href={`#${s.id}`}
                    onClick={() => dispatch({ type: "jump", id: s.id })}
                    className="flex min-w-0 items-center justify-between gap-2 rounded py-1.5 text-sm no-underline"
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-2">
                      <span className="telemetry-num shrink-0 font-mono text-xs text-[var(--sumi-muted)]">
                        {String(s.index).padStart(2, "0")}
                      </span>
                      <span className={isActive ? "min-w-0 truncate font-medium text-[var(--sumi)]" : "min-w-0 truncate text-[var(--sumi-muted)]"}>
                        {s.heading}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-xs text-[var(--sumi-muted)]">
                      {s.hasCode ? "code" : s.hasTable ? "tbl" : ""}
                    </span>
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
