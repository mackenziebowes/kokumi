import { Bot, Check, Copy, Link2, Terminal } from "lucide-react";
import type { CodexAudience, CodexEntry } from "../domain/reference-codex";

export interface CodexEntryDetailProps {
  entry: CodexEntry;
  audience: CodexAudience;
  onJump: (id: string) => void;
}

export function CodexEntryDetail({ entry, audience, onJump }: CodexEntryDetailProps) {
  const snippet = audience === "human" ? entry.humanCmd : entry.agentDirective;
  const isHuman = audience === "human";

  return (
    <div id={`${entry.id}-panel`} className="grid gap-3 border-t border-border/80 bg-[var(--washi)] p-3.5">
      <dl className="grid gap-2.5 md:grid-cols-3">
        {[
          { label: "Trigger", value: entry.trigger, mono: true },
          { label: "Meaning", value: entry.meaning, mono: false },
          { label: "Next move", value: entry.nextMove, mono: false },
        ].map((item) => (
          <div key={item.label} className="min-w-0 border border-border/70 bg-[var(--washi-card)] p-2.5">
            <dt className="font-mono text-xs font-semibold text-[var(--sumi-muted)]">{item.label}</dt>
            <dd className={`mt-1 break-words text-xs leading-5 text-[var(--sumi)] ${item.mono ? "font-mono" : ""}`}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>

      <div
        data-copy-block
        data-copy-state="idle"
        className={
          isHuman
            ? "surface-basalt grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-[var(--basalt-hair)] px-3 py-2 text-[var(--basalt-ink)]"
            : "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-border bg-[var(--washi-card)] px-3 py-2 text-[var(--sumi)]"
        }
      >
        <div className="flex min-w-0 items-center gap-2 font-mono text-xs">
          {isHuman ? (
            <Terminal className="size-3.5 shrink-0 text-[var(--band-verified)]" aria-hidden="true" />
          ) : (
            <Bot className="size-3.5 shrink-0 text-[var(--band-verified-ink)]" aria-hidden="true" />
          )}
          <code className={isHuman ? "cmd-scroll overflow-x-auto whitespace-nowrap py-0.5" : "whitespace-normal break-words leading-5"}>
            {snippet}
          </code>
        </div>
        <button
          type="button"
          data-copy-code={snippet}
          data-copy-state="idle"
          aria-label={`Copy ${audience} command for ${entry.symbol}`}
          className={
            isHuman
              ? "group inline-flex min-w-[5.25rem] items-center justify-center gap-1.5 border border-[var(--basalt-hair)] bg-[var(--basalt-elevated)] px-2.5 py-1 font-mono text-xs text-[var(--basalt-ink)]"
              : "group inline-flex min-w-[5.25rem] items-center justify-center gap-1.5 border border-border bg-[var(--washi)] px-2.5 py-1 font-mono text-xs text-[var(--sumi)]"
          }
        >
          <Copy className="size-3.5 group-data-[copy-state=confirmed]:hidden group-data-[copy-state=staged]:hidden" aria-hidden="true" />
          <Check className="hidden size-3.5 text-[var(--band-verified)] group-data-[copy-state=confirmed]:block group-data-[copy-state=staged]:block" aria-hidden="true" />
          <span data-copy-label>Copy</span>
        </button>
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex flex-wrap items-center gap-1.5">
          {entry.linksTo?.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => onJump(link.id)}
              className="inline-flex items-center gap-1 border border-border bg-[var(--washi-card)] px-2 py-1 font-mono text-xs text-[var(--sumi)] transition-colors hover:border-[var(--sumi-muted)]"
            >
              <Link2 className="size-3 text-[var(--sumi-muted)]" aria-hidden="true" />
              <span>{link.label}</span>
            </button>
          ))}
        </div>
        <a
          href={`#${entry.id}`}
          data-copy-anchor={entry.id}
          aria-label={`Copy link to ${entry.symbol}`}
          className="font-mono text-xs text-[var(--sumi-muted)] underline underline-offset-4 hover:text-[var(--sumi)]"
        >
          #{entry.id}
        </a>
      </div>
    </div>
  );
}
