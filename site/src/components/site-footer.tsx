import { footerColumns, isFooterLinkVisible } from "../content/footer";
import { newsletterForm } from "../content/forms";
import { site } from "../content/site";
import { ShellForm } from "./shell-form";

export function SiteFooter() {
  const counted = site.beacon ? "This site is counted by Kokumi. No cookies." : "No cookies on this site.";
  return (
    <footer className="mt-16 border-t border-border">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10">
        <ShellForm spec={newsletterForm} />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {footerColumns.map((column) => (
            <div key={column.heading}>
              <h2 className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{column.heading}</h2>
              <ul className="grid gap-1">
                {column.links.filter(isFooterLinkVisible).map((link) => (
                  <li key={link.href}>
                    <a href={link.href} className="text-sm">{link.label}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4 text-sm text-muted-foreground">
          <span>© 2026 {site.legalEntity}</span>
          <a href={`${site.githubUrl}/blob/master/LICENSE`}>MIT licensed</a>
          <span>{counted}</span>
          {site.xUrl ? <a href={site.xUrl}>X</a> : null}
          {site.linkedInUrl ? <a href={site.linkedInUrl}>LinkedIn</a> : null}
          <a href={site.githubUrl}>GitHub</a>
          <a href="/blog/rss.xml">RSS</a>
        </div>
      </div>
    </footer>
  );
}
