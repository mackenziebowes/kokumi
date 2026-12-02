import type { HorizonItem } from "../domain/signal-horizon";

export function SignalHorizonChart({ item }: { item: HorizonItem }) {
  const w = 480;
  const h = 136;
  const maxVal = Math.max(item.day7, item.day30 ?? item.day7, item.median7d * 1.4, 10);
  const toY = (v: number) => Math.round(h - 24 - (v / maxVal) * (h - 44));

  const medY = toY(item.median7d);
  const x1 = 76;
  const x7 = 256;
  const x30 = 436;
  const y1 = toY(item.day1);
  const y7 = toY(item.day7);
  const y30 = toY(item.day30 ?? Math.round(item.day7 * 1.18));

  return (
    <div className="min-w-0 border border-[var(--washi-hair)] bg-washi-card p-5">
      <div className="flex items-start justify-between gap-3 border-b border-[var(--washi-hair)] pb-3">
        <div className="min-w-0 flex-1">
          <div className="truncate font-heading text-base font-medium text-[var(--sumi)]">{item.title}</div>
          <div className="mt-0.5 truncate font-mono text-xs text-[var(--sumi-muted)]">
            {item.path} · published {item.publishedAt}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 pt-0.5 font-mono text-xs font-medium text-[var(--band-moved)]">
          <span className="hanko-dot" aria-hidden="true" />
          {item.ratioLabel}
        </span>
      </div>

      <div className="mt-4">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-[136px] w-full" aria-label={`Post scorecard for ${item.title}`}>
          <line x1="16" y1={medY} x2={w - 16} y2={medY} stroke="var(--washi-hair)" strokeWidth="1" strokeDasharray="4 4" />
          <text x="16" y={Math.min(h - 22, medY + 14)} fontSize="12" fill="var(--sumi-muted)" fontFamily="monospace">
            MEDIAN {item.median7d}
          </text>

          <path d={`M ${x1} ${y1} L ${x7} ${y7}`} fill="none" stroke="var(--sumi)" strokeWidth="2" />
          <path
            d={`M ${x7} ${y7} L ${x30} ${y30}`}
            fill="none"
            stroke={item.day30 === null ? "var(--band-claimed-ink)" : "var(--sumi)"}
            strokeWidth={item.day30 === null ? "1.35" : "2"}
            strokeDasharray={item.day30 === null ? "5 4" : undefined}
          />

          <line x1={x7} y1={y7} x2={x7} y2={h - 18} stroke="var(--band-moved)" strokeOpacity="0.3" strokeWidth="1" />
          <circle cx={x1} cy={y1} r="3.5" fill="var(--sumi)" />
          <circle cx={x7} cy={y7} r="4.5" fill="var(--band-moved)" />
          <circle cx={x30} cy={y30} r="3.5" fill={item.day30 === null ? "var(--band-claimed-ink)" : "var(--sumi)"} />

          <text x={x1} y={h - 4} textAnchor="middle" fontSize="12" fill="var(--sumi-muted)" fontFamily="monospace">D1</text>
          <text x={x7} y={h - 4} textAnchor="middle" fontSize="12" fill="var(--sumi)" fontFamily="monospace">D7</text>
          <text x={x30} y={h - 4} textAnchor="middle" fontSize="12" fill="var(--sumi-muted)" fontFamily="monospace">
            {item.day30 === null ? "D30 PENDING" : "D30"}
          </text>
        </svg>
      </div>

      <div className="telemetry-num mt-3 grid grid-cols-3 divide-x divide-[var(--washi-hair)] border-t border-[var(--washi-hair)] pt-3 font-mono text-xs">
        <div className="pr-2">
          <div className="text-xs uppercase text-[var(--sumi-muted)]">Day 1</div>
          <div className="mt-0.5 text-sm font-semibold text-[var(--sumi)]">{item.day1}</div>
        </div>
        <div className="px-3">
          <div className="text-xs uppercase text-[var(--sumi-muted)]">Day 7</div>
          <div className="mt-0.5 text-sm font-semibold text-[var(--sumi)]">{item.day7}</div>
        </div>
        <div className="pl-3">
          <div className="text-xs uppercase text-[var(--sumi-muted)]">Day 30</div>
          <div className="mt-0.5 text-sm font-semibold" style={{ color: item.day30 === null ? "var(--band-claimed-ink)" : "var(--sumi)" }}>
            {item.day30 === null ? "Pending" : item.day30}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-[var(--sumi-muted)]">{item.sourceNote}</p>
    </div>
  );
}
