import type { MinimapEvent, MinimapSection } from "../domain/doc-minimap";

function DensityTicks({ weight }: { weight: 1 | 2 | 3 | 4 }) {
  return (
    <span className="inline-flex w-4 shrink-0 items-center gap-0.5" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <span
          key={n}
          className={`h-2 w-0.5 rounded-full ${
            n <= weight ? "bg-[var(--sumi-muted)]" : "bg-border"
          }`}
        />
      ))}
    </span>
  );
}

export function DesktopMinimapRail({
  sections,
  activeId,
  dispatch,
}: {
  sections: readonly MinimapSection[];
  activeId: string;
  dispatch: (e: MinimapEvent) => void;
}) {
  return (
    <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start">
      <nav aria-label="Section map" className="grid gap-1.5 border-l border-[var(--washi-hair)]">
        {sections.map((s) => {
          const isActive = s.id === activeId;
          return (
            <a
              key={s.id}
              href={`#${s.id}`}
              aria-current={isActive ? "location" : undefined}
              onClick={() => dispatch({ type: "jump", id: s.id })}
              className={`-ml-px flex items-start gap-2.5 border-l-2 py-1.5 pl-3 text-sm leading-snug no-underline transition-colors ${
                isActive ? "border-[var(--band-human-ink)]" : "border-transparent hover:border-[var(--sumi-muted)]"
              }`}
            >
              <span className={`telemetry-num font-mono text-xs ${isActive ? "font-semibold text-[var(--band-human-ink)]" : "text-[var(--sumi-muted)]"}`}>
                {String(s.index).padStart(2, "0")}
              </span>
              <span className="grid min-w-0 flex-1 gap-1">
                <span className={isActive ? "font-medium text-[var(--sumi)]" : "text-[var(--sumi-muted)]"}>
                  {s.heading}
                </span>
                <span className="flex items-center gap-2">
                  <DensityTicks weight={s.weight} />
                  {s.hasCode ? <span className="font-mono text-xs text-[var(--sumi-muted)]">code</span> : null}
                  {s.hasTable ? <span className="font-mono text-xs text-[var(--sumi-muted)]">tbl</span> : null}
                </span>
              </span>
            </a>
          );
        })}
      </nav>
    </aside>
  );
}
