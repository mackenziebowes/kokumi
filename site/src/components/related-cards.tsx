export interface RelatedLink {
  readonly href: string;
  readonly label: string;
}

/**
 * Two-column CSS Grid of bordered Washi cards for related and follow-up links.
 */
export function RelatedCards({ links }: { links: readonly RelatedLink[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {links.map((link) => (
        <li key={link.href} className="border border-border bg-[var(--washi-card)] px-3.5 py-2.5 text-sm">
          <a href={link.href} className="underline underline-offset-4">{link.label}</a>
        </li>
      ))}
    </ul>
  );
}
