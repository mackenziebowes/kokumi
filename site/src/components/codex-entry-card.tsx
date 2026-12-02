import { ChevronDown } from "lucide-react";
import type { CodexAudience, CodexBadgeTone, CodexEntry } from "../domain/reference-codex";
import { CodexEntryDetail } from "./codex-entry-detail";

const TONE_RING: Record<CodexBadgeTone, string> = {
  verified: "border-verdigris/45 bg-band-verified/16",
  human: "border-[var(--band-human-ink)]/45 bg-band-human/16",
  claimed: "border-brass/45 bg-band-claimed/18",
  alert: "border-band-moved/50 bg-band-moved/14",
  neutral: "border-border bg-[var(--washi)]",
};

const TONE_DOT: Record<CodexBadgeTone, string> = {
  verified: "bg-[var(--band-verified-ink)]",
  human: "bg-[var(--band-human-ink)]",
  claimed: "bg-[var(--band-claimed-ink)]",
  alert: "bg-[var(--band-moved)]",
  neutral: "bg-[var(--sumi-muted)]",
};

export interface CodexEntryCardProps {
  entry: CodexEntry;
  expanded: boolean;
  audience: CodexAudience;
  onToggle: (id: string) => void;
  onJump: (id: string) => void;
}

export function CodexEntryCard({
  entry,
  expanded,
  audience,
  onToggle,
  onJump,
}: CodexEntryCardProps) {
  return (
    <article
      id={entry.id}
      className="min-w-0 scroll-mt-28 overflow-hidden border border-border bg-[var(--washi-card)] transition-colors data-[expanded=true]:border-[var(--sumi-muted)] lg:scroll-mt-20"
      data-expanded={expanded ? "true" : "false"}
    >
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={`${entry.id}-panel`}
        onClick={() => onToggle(entry.id)}
        className="grid w-full grid-cols-[5rem_minmax(0,1fr)_1.25rem] items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--washi)]"
      >
        <span className={`inline-flex items-center justify-center gap-1.5 border px-2 py-0.5 font-mono text-xs font-semibold text-[var(--sumi)] ${TONE_RING[entry.tone]}`}>
          <span className={`size-1.5 rounded-full ${TONE_DOT[entry.tone]}`} aria-hidden="true" />
          <span>{entry.code}</span>
        </span>
        <span className="grid min-w-0 gap-0.5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:items-center sm:gap-3">
          <span className="truncate font-mono text-xs font-semibold text-[var(--sumi)]">{entry.symbol}</span>
          <span className="truncate text-xs text-[var(--sumi-muted)]">{entry.nextMove}</span>
        </span>
        <ChevronDown
          className={`size-4 text-[var(--sumi-muted)] transition-transform ${expanded ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {expanded ? <CodexEntryDetail entry={entry} audience={audience} onJump={onJump} /> : null}
    </article>
  );
}
