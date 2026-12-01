import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export interface FaqItem {
  readonly q: string;
  readonly a: ReactNode;
}

export function FaqList({ items }: { items: readonly FaqItem[] }) {
  return (
    <div className="grid gap-2">
      {items.map((item) => (
        <details key={item.q} className="group border border-border bg-[var(--washi-card)]">
          <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_1.25rem] items-center gap-3 px-4 py-3 font-medium text-[var(--sumi)] marker:content-none hover:bg-[var(--washi)]">
            <span>{item.q}</span>
            <ChevronDown
              className="size-4 text-[var(--sumi-muted)] transition-transform duration-150 group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>
          <div className="border-t border-border/70 px-4 py-3 text-sm leading-6 text-foreground">
            {item.a}
          </div>
        </details>
      ))}
    </div>
  );
}
