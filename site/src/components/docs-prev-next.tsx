import { ArrowLeft, ArrowRight } from "lucide-react";
import { progressionFor } from "../domain/docs-quest";

export function DocsPrevNext({ currentPath }: { currentPath: string }) {
  const { prev, next } = progressionFor(currentPath);
  if (!prev && !next) return null;

  return (
    <nav
      aria-label="Documentation sequence"
      className="mt-10 grid gap-3 border-t border-border pt-6 sm:grid-cols-2"
    >
      {prev ? (
        <a
          href={prev.path}
          className="group flex flex-col gap-1 rounded-xl border border-border bg-[var(--washi-card)] p-4 no-underline transition-colors hover:border-[var(--sumi-muted)]"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--sumi-muted)]">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Previous · {String(prev.step).padStart(2, "0")}
          </span>
          <span className="font-heading text-base font-semibold text-[var(--sumi)]">{prev.title}</span>
          <span className="text-xs text-[var(--sumi-muted)]">{prev.summary}</span>
        </a>
      ) : (
        <div className="hidden sm:block" />
      )}

      {next ? (
        <a
          href={next.path}
          className="group flex flex-col items-start gap-1 rounded-xl border border-border bg-[var(--washi-card)] p-4 text-left no-underline transition-colors hover:border-[var(--sumi-muted)] sm:items-end sm:text-right"
        >
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--sumi-muted)]">
            Next · {String(next.step).padStart(2, "0")}
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </span>
          <span className="font-heading text-base font-semibold text-[var(--sumi)]">{next.title}</span>
          <span className="text-xs text-[var(--sumi-muted)]">{next.summary}</span>
        </a>
      ) : null}
    </nav>
  );
}
