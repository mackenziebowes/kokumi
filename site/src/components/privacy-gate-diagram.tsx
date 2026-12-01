import { GATE_SAMPLES, gateTrace, reduceGate, type GateSample } from "../domain/privacy-gate";

export function PrivacyGateDiagram({
  sample,
  onSelect,
}: {
  sample: GateSample;
  onSelect: (next: GateSample) => void;
}) {
  const trace = gateTrace(sample);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      onSelect(reduceGate(sample, { type: "step", dir: 1 }));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      onSelect(reduceGate(sample, { type: "step", dir: -1 }));
    }
  }

  return (
    <div className="overflow-hidden rounded-md border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)]/75 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--basalt-hair)] bg-black/30 px-4 py-3">
        <div
          className="inline-flex flex-wrap rounded border border-[var(--basalt-hair)] bg-black/45 p-0.5"
          role="tablist"
          aria-label="Worker privacy trace"
          onKeyDown={onKeyDown}
        >
          {GATE_SAMPLES.map((id) => {
            const active = sample === id;
            return (
              <button
                key={id}
                id={`gate-tab-${id}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onSelect(id)}
                className={`rounded-sm px-2.5 py-1.5 font-mono text-xs ${
                  active
                    ? "bg-[var(--basalt-ink)] font-medium text-[var(--basalt)]"
                    : "text-[var(--basalt-muted)] hover:text-[var(--basalt-ink)]"
                }`}
              >
                {gateTrace(id).tabLabel}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-xs text-[var(--band-verified)]">RAW_IP_OPT_IN = false</span>
      </div>

      <div className="grid gap-4 p-5" role="tabpanel" aria-labelledby={`gate-tab-${sample}`}>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded border border-[var(--basalt-hair)] bg-black/25 p-3.5">
            <div className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--basalt-muted)]">
              1. {trace.incomingLabel}
            </div>
            <ul className="telemetry-num mt-2 grid gap-1 font-mono text-xs text-[var(--basalt-ink)]/85">
              {trace.incoming.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>

          <div className="rounded border border-[var(--basalt-hair)] bg-black/25 p-3.5">
            <div className="font-mono text-xs uppercase tracking-[0.1em] text-[var(--band-moved)]">
              2. Stripped at edge aperture
            </div>
            <ul className="mt-2 grid gap-1 font-mono text-xs text-[var(--basalt-muted)]">
              {trace.discarded.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <span className="hanko-dot shrink-0" aria-hidden="true" />
                  <span className="line-through decoration-[var(--band-moved)]/65">{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded border border-[var(--band-claimed-ink)]/45 bg-black/35 px-3.5 py-2.5 font-mono text-xs text-[var(--band-claimed)]">
          {trace.hashExpr}
        </div>

        <div className="rounded border border-[var(--band-verified)]/30 bg-[var(--basalt)]/90 p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase tracking-[0.1em] text-[var(--band-verified)]">
            <span>3. Written to D1 ({trace.storedTable})</span>
            <span>0 cookies · 0 raw IPs</span>
          </div>
          <div className="telemetry-num mt-2 grid gap-1.5 font-mono text-xs text-[var(--basalt-ink)]">
            {trace.storedFields.map((row) => (
              <div key={row} className="overflow-x-auto rounded bg-black/40 px-2.5 py-1.5 text-xs">
                {row}
              </div>
            ))}
          </div>
          <p className="mt-2.5 text-xs text-[var(--basalt-muted)]">{trace.footnote}</p>
        </div>
      </div>
    </div>
  );
}
