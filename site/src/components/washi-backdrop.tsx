const ITEMS = [
  { color: "var(--band-verified-ink)", name: "Verified agent", text: "IP matched against operator range" },
  { color: "var(--band-claimed-ink)", name: "Claimed agent", text: "User-Agent unverified by IP" },
  { color: "var(--band-human-ink)", name: "Human reader", text: "Daily rotating salt, zero cookies" },
  { color: "var(--band-moved)", name: "Moved anomaly", text: "Peak day breaking your 14d median" },
];

export function WashiSurveyBackdrop() {
  return (
    <svg
      className="pointer-events-none absolute right-[-6%] top-8 z-[2] h-[640px] w-[640px] opacity-70"
      viewBox="0 0 720 720"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="420" cy="340" r="140" stroke="rgba(154,122,68,0.28)" strokeWidth="0.75" />
      <circle cx="420" cy="340" r="230" stroke="rgba(154,122,68,0.22)" strokeWidth="0.75" strokeDasharray="3 5" />
      <circle cx="420" cy="340" r="320" stroke="rgba(154,122,68,0.18)" strokeWidth="0.75" />
      <path d="M 100 340 L 700 340 M 420 20 L 420 680" stroke="rgba(154,122,68,0.16)" strokeWidth="0.75" />
      <path d="M 180 510 Q 380 390 660 170" stroke="rgba(184,68,42,0.22)" strokeWidth="0.85" />
    </svg>
  );
}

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
