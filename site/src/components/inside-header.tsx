import { Breadcrumbs } from "./route-lists";
import { StatusBadge } from "./status-badge";

export interface InsideHeaderProps {
  path: string;
  title: string;
  feature?: string;
  lead?: string;
  note?: string;
  prUrl?: string;
  action?: { href: string; label: string };
}

export function InsideHeader({
  path,
  title,
  feature,
  lead,
  note,
  prUrl,
  action,
}: InsideHeaderProps) {
  return (
    <header className="grid gap-2 border-b border-border pb-6">
      <Breadcrumbs path={path} />
      <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <div className="grid gap-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-heading text-3xl font-semibold tracking-tight text-[var(--sumi)] sm:text-4xl">
              {title}
            </h1>
            {feature ? <StatusBadge feature={feature} /> : null}
          </div>
          {lead ? <p className="max-w-2xl text-base leading-7 text-muted-foreground">{lead}</p> : null}
          {note ? <p className="max-w-2xl text-sm text-[var(--sumi-muted)]">{note}</p> : null}
          {prUrl ? (
            <p className="text-sm">
              <a href={prUrl} className="underline underline-offset-4">Pull request</a>
            </p>
          ) : null}
        </div>
        {action ? (
          <a
            href={action.href}
            data-slot="button"
            className="inline-flex min-h-10 items-center justify-center border border-[var(--basalt-hair)] bg-[var(--basalt)] px-5 py-2 font-mono text-xs font-medium text-[var(--basalt-ink)] no-underline transition-colors hover:bg-[var(--basalt-elevated)]"
          >
            {action.label}
          </a>
        ) : null}
      </div>
    </header>
  );
}
