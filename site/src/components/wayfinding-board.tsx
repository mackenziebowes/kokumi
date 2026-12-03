import type { WayfindingLane } from "../content/home-wayfinding";

export interface WayfindingBoardProps {
  title: string;
  body: string;
  lanes: readonly WayfindingLane[];
}

export function WayfindingBoard({ title, body, lanes }: WayfindingBoardProps) {
  return (
    <div id="wayfinding" className="mt-14 border-t border-[var(--washi-hair)] pt-10" data-keep-clear>
      <div className="grid gap-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-end">
        <h2 className="font-heading text-[clamp(1.6rem,2.6vw,2.15rem)] font-medium leading-[1.1] tracking-[-0.025em] text-[var(--sumi)]">
          {title}
        </h2>
        <p className="text-sm leading-relaxed text-[var(--sumi-muted)] lg:text-base">{body}</p>
      </div>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        {lanes.map((lane) => (
          <div key={lane.role} className="border border-[var(--washi-hair)] bg-[var(--washi-card)]/95 p-5">
            <h3 className="font-heading text-lg font-medium text-[var(--sumi)]">{lane.role}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[var(--sumi-muted)]">{lane.summary}</p>
            <div className="mt-4 grid gap-2">
              {lane.doors.map((door) => (
                <a
                  key={door.href}
                  href={door.href}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-[var(--washi-hair)] bg-[var(--washi)]/60 px-3.5 py-2.5 transition-colors hover:border-[var(--sumi)]"
                >
                  <span className="grid min-w-0 gap-0.5">
                    <span className="text-sm font-medium text-[var(--sumi)]">{door.label}</span>
                    <span className="text-xs text-[var(--sumi-muted)]">{door.detail}</span>
                  </span>
                  <span className="font-mono text-xs text-[var(--sumi-muted)]">{door.href}</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
