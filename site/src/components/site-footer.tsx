import { footerColumns, isFooterLinkVisible } from "../content/footer";
import { site } from "../content/site";
import { ShellForm } from "./shell-form";
import { newsletterForm } from "../content/forms";
import { MeridianMark } from "./site-header";

export function SiteFooter({ flush = false }: { flush?: boolean }) {
  const counted = site.beacon ? "This site is counted by Kokumi. No cookies." : "No cookies on this site.";
  const visibleColumns = footerColumns
    .map((column) => ({ ...column, links: column.links.filter(isFooterLinkVisible) }))
    .filter((column) => column.links.length > 0);
  return (
    <footer className={flush ? "bg-[var(--washi)] text-[var(--sumi)]" : "mt-16 border-t border-border bg-[var(--washi)] text-[var(--sumi)]"}>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12">
        <div className="grid gap-8 border-b border-border pb-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div className="grid gap-2">
            <div className="inline-flex items-center gap-2 font-[var(--font-heading)] text-base font-semibold tracking-tight">
              <MeridianMark />
              <span>Kokumi</span>
            </div>
            <p className="max-w-md text-sm text-muted-foreground">
              Open-source edge analytics separating real visitors from verified and claimed AI agents on your own Cloudflare account.
            </p>
          </div>
          <div className="lg:[&>form]:mt-0 lg:[&>form]:ml-auto">
            <ShellForm spec={newsletterForm} />
          </div>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {visibleColumns.map((column) => (
            <div key={column.heading}>
              <h2 className="mb-2.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{column.heading}</h2>
              <ul className="grid gap-1.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-sm text-foreground/85 hover:text-foreground hover:underline">{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-border pt-5 text-sm text-muted-foreground">
          <span>© 2026 {site.legalEntity}</span>
          <a href={`${site.githubUrl}/blob/master/LICENSE`} className="hover:text-foreground hover:underline">MIT licensed</a>
          <span>{counted}</span>
          {site.xUrl ? <a href={site.xUrl} className="hover:text-foreground hover:underline">X</a> : null}
          {site.linkedInUrl ? <a href={site.linkedInUrl} className="hover:text-foreground hover:underline">LinkedIn</a> : null}
          <a href={site.githubUrl} className="hover:text-foreground hover:underline">GitHub</a>
          <a href="/blog/rss.xml" className="hover:text-foreground hover:underline">RSS</a>
        </div>
      </div>
    </footer>
  );
}
