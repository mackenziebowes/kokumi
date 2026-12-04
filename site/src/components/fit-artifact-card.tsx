import { useEffect, useRef, useState } from "react";
import { resolveArtifact, SITE_HOSTS, type FitState, type SiteHost } from "../domain/phase2-fit";

export interface FitArtifactCardProps {
  state: FitState;
  onSelectHost: (host: SiteHost) => void;
}

const hostTone = (on: boolean) =>
  on
    ? "bg-[var(--sumi)] text-[var(--washi)]"
    : "text-[var(--sumi-muted)] hover:bg-black/5 hover:text-[var(--sumi)]";

export function FitArtifactCard({ state, onSelectHost }: FitArtifactCardProps) {
  const art = resolveArtifact(state);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setCopied(false);
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, [art.code]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function onCopy() {
    try {
      if (!navigator?.clipboard?.writeText) return;
      await navigator.clipboard.writeText(art.code);
      setCopied(true);
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-10 border border-[var(--washi-hair)] bg-[var(--washi-card)]" data-keep-clear>
      <div
        className="grid grid-cols-1 divide-y divide-[var(--washi-hair)] border-b border-[var(--washi-hair)] bg-[var(--washi)]/75 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        role="group"
        aria-label="Where is your site hosted"
      >
        {SITE_HOSTS.map((h) => (
          <button
            key={h.id}
            type="button"
            aria-pressed={state.host === h.id}
            onClick={() => onSelectHost(h.id)}
            className={`px-4 py-3 text-left text-sm font-medium transition-colors ${hostTone(state.host === h.id)}`}
          >
            {h.label}
          </button>
        ))}
      </div>

      <div className="grid gap-6 p-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:p-6">
        <div className="grid content-between gap-5">
          <div className="grid gap-2.5">
            <span className="inline-grid w-fit border border-[var(--washi-hair)] bg-[var(--washi)] px-2.5 py-1 font-mono text-xs font-medium text-[var(--sumi)]">
              {art.badge}
            </span>
            <p className="font-heading text-lg font-medium leading-snug text-[var(--sumi)]">{art.lift}</p>
            <p className="text-base leading-relaxed text-[var(--sumi-muted)]">{art.boundary}</p>
          </div>
          <div className="grid auto-cols-max grid-flow-col items-center gap-5">
            <a
              href={art.actionLink.href}
              data-slot="button"
              className="inline-grid place-items-center bg-[var(--sumi)] px-4 py-2 text-sm font-medium text-[var(--washi)] transition-colors hover:opacity-90"
            >
              {art.actionLink.label}
            </a>
            {art.secondaryAction ? (
              <a href={art.secondaryAction.href} className="text-sm font-medium">{art.secondaryAction.label}</a>
            ) : null}
          </div>
        </div>

        <div className="grid content-start border border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)]">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[var(--basalt-hair)] px-4 py-2.5">
            <span className="truncate font-mono text-xs text-[var(--basalt-muted)]">{art.codeLabel}</span>
            <button
              type="button"
              onClick={onCopy}
              className="border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-3 py-1.5 text-sm font-medium text-[var(--basalt-ink)] transition-colors hover:border-[var(--basalt-ink)]/45"
            >
              {copied ? "Copied" : art.copyLabel}
            </button>
          </div>
          <pre className="telemetry-num m-0 overflow-x-auto p-4 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words text-[var(--basalt-ink)]">
            {art.code}
          </pre>
        </div>
      </div>
    </div>
  );
}
