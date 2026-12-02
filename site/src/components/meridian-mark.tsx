export function MeridianMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true" className="shrink-0">
      <line x1="8" y1="1.5" x2="8" y2="14.5" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.2" />
      <line x1="4" y1="4.5" x2="8" y2="4.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <line x1="4" y1="11.5" x2="8" y2="11.5" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1" />
      <circle cx="8" cy="8" r="2.6" fill="var(--band-moved)" />
    </svg>
  );
}
