import type { WayfindingLane } from "../content/home-wayfinding";

export interface WayfindingBoardProps {
  title: string;
  body: string;
  lanes: readonly WayfindingLane[];
}

export function WayfindingBoard({ title, body, lanes }: WayfindingBoardProps) {
  return (
    <div className="mt-12 border-t border-[var(--washi-hair)] pt-8" data-keep-clear>
      <h2 className="font-heading text-2xl font-medium text-[var(--sumi)]">{title}</h2>
      <p className="mt-2 max-w-[54ch] text-base text-[var(--sumi-muted)]">{body}</p>
      <div className="mt-5 grid gap-5 md:grid-cols-2">
        {lanes.map((lane) => (
          <div key={lane.role} className="grid gap-2.5 border border-[var(--washi-hair)] bg-[var(--washi-card)] p-4">
            <h3 className="font-heading text-base font-medium text-[var(--sumi)]">{lane.role}</h3>
            <div className="grid gap-1.5">
              {lane.doors.map((d) => (
                <a
                  key={d.href}
                  href={d.href}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 border border-[var(--washi-hair)] bg-[var(--washi)]/60 px-3 py-2 text-sm text-[var(--sumi)] hover:border-[var(--sumi)]"
                >
                  <span>{d.label}</span>
                  <span className="font-mono text-xs text-[var(--sumi-muted)]">{d.href}</span>
                </a>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
