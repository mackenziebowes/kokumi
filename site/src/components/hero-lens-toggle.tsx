import { lensReadout, type LensMode } from "../domain/hero-lens";

export function HeroLensToggle({
  mode,
  onSelect,
}: {
  mode: LensMode;
  onSelect: (next: LensMode) => void;
}) {
  const info = lensReadout(mode);
  const isEdge = mode === "edge";

  return (
    <div className="mt-7 rounded-md border border-[var(--basalt-hair)] bg-[var(--basalt)]/85 p-3.5 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="inline-flex rounded border border-[var(--basalt-hair)] bg-black/40 p-0.5"
          role="tablist"
          aria-label="Telemetry capture mode"
        >
          {(["edge", "script"] as const).map((choice) => {
            const active = mode === choice;
            const label = choice === "edge" ? "Kokumi Edge" : "Page Script Only";
            return (
              <button
                key={choice}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelect(choice)}
                className={`rounded-sm px-3 py-1.5 font-mono text-xs transition-colors duration-75 ${
                  active
                    ? "bg-[var(--basalt-ink)] font-medium text-[var(--basalt)]"
                    : "text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <span className={`font-mono text-xs tracking-wider ${isEdge ? "text-[var(--band-verified)]" : "text-[var(--band-claimed)]"}`}>
          {info.status}
        </span>
      </div>

      <div className="telemetry-num mt-3 flex flex-wrap gap-x-5 gap-y-1.5 border-t border-[var(--basalt-hair)] pt-2.5 font-mono text-xs text-[var(--basalt-ink)]/85">
        <span>
          <b className={isEdge ? "font-medium text-[var(--band-verified)]" : "font-medium text-[var(--band-moved)]"}>
            {info.verifiedAi}
          </b>{" "}
          verified AI
        </span>
        <span>
          <b className={isEdge ? "font-medium text-[var(--band-claimed)]" : "font-medium text-[var(--band-moved)]"}>
            {info.mdTwins}
          </b>{" "}
          .md twins
        </span>
        <span>
          <b className="font-medium text-[var(--band-human)]">{info.humans}</b>{" "}
          {info.blindNote ?? "humans · zero cookies"}
        </span>
      </div>
    </div>
  );
}
