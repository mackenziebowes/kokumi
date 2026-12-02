const ITEMS = [
  { color: "var(--band-verified-ink)", name: "Verified agent", text: "IP matched against operator range" },
  { color: "var(--band-claimed-ink)", name: "Claimed agent", text: "User-Agent unverified by IP" },
  { color: "var(--band-human-ink)", name: "Human reader", text: "Daily rotating salt, zero cookies" },
  { color: "var(--band-moved)", name: "Moved anomaly", text: "Peak day breaking your 14d median" },
];

export function WashiLegend() {
  return (
    <div className="mt-7 grid gap-2.5 border-t border-[var(--washi-hair)] pt-5 font-mono text-xs text-[var(--sumi-muted)]">
      {ITEMS.map((row) => (
        <div key={row.name} className="flex items-center gap-2.5">
          <span className="inline-block h-[2px] w-3 shrink-0" style={{ background: row.color }} aria-hidden="true" />
          <span>
            <b className="font-medium text-[var(--sumi)]">{row.name}</b>: {row.text}
          </span>
        </div>
      ))}
    </div>
  );
}
