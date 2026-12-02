import type { DualLensData } from "../domain/dual-lens";

export function DualSparkline({ points, median }: { points: number[]; median: number }) {
  const w = 440;
  const h = 76;
  const max = Math.max(median * 1.2, ...points, 1);
  const toY = (v: number) => Math.round(h - 10 - (v / max) * (h - 22));
  const medY = toY(median);
  const coords = points.map((v, i) => ({
    x: Math.round(8 + (i / Math.max(1, points.length - 1)) * (w - 16)),
    y: toY(v),
    v,
  }));
  const d = coords.map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x} ${pt.y}`).join(" ");
  const peak = coords.reduce((a, b) => (b.v > a.v ? b : a), coords[0]);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-[76px] w-full" aria-label="7-day readers against 14-day median">
      <line x1="0" y1={medY} x2={w} y2={medY} stroke="var(--washi-hair)" strokeWidth="1" strokeDasharray="4 4" />
      <text x="6" y={Math.max(14, medY - 5)} fontSize="12" fill="var(--sumi-muted)" fontFamily="monospace">
        MEDIAN {median}/DAY
      </text>
      <path d={d} fill="none" stroke="var(--sumi)" strokeWidth="1.75" />
      {peak ? (
        <g>
          <line x1={peak.x} y1={peak.y} x2={peak.x} y2={h - 4} stroke="var(--band-moved)" strokeOpacity="0.32" strokeWidth="1" />
          <circle cx={peak.x} cy={peak.y} r="4" fill="var(--band-moved)" />
        </g>
      ) : null}
    </svg>
  );
}

export function DualOperatorList({ operators }: { operators: DualLensData["operators"] }) {
  return (
    <div className="mt-4 border border-[var(--washi-hair)] bg-washi-card p-4">
      <div className="mb-2 flex justify-between font-mono text-xs uppercase tracking-[0.08em] text-[var(--sumi-muted)]">
        <span>Top operators</span>
        <span>14d hits</span>
      </div>
      {operators.map((op) => (
        <div
          key={op.product}
          className="telemetry-num grid grid-cols-[minmax(0,1fr)_40px_60px] items-center gap-2.5 border-t border-[var(--washi-hair)]/60 py-1.5 font-mono text-xs sm:grid-cols-[122px_1fr_44px_64px]"
        >
          <span className="truncate text-[var(--sumi)]">{op.product}</span>
          <div className="hidden h-1.5 overflow-hidden rounded-full bg-black/5 sm:block">
            <div
              className="h-full rounded-full"
              style={{
                width: `${op.pct}%`,
                background: op.band === "verified" ? "var(--band-verified-ink)" : "var(--band-claimed-ink)",
              }}
            />
          </div>
          <span className="text-right text-[var(--sumi)]">{op.total}</span>
          <span
            className="text-right"
            style={{ color: op.band === "verified" ? "var(--band-verified-ink)" : "var(--band-claimed-ink)" }}
          >
            {op.band}
          </span>
        </div>
      ))}
    </div>
  );
}
