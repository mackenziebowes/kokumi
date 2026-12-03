import { cn } from "cn";
import { featureByKey, featureByPath } from "../content/features";
import type { MegaMenuData, NavLink } from "../content/nav";
import { routeByPath } from "../content/routes";
import { eventAttrs } from "../ports/events";
import { StatusBadge } from "./status-badge";

function labelFor(link: NavLink): string {
  if (link.label) return link.label;
  return featureByPath(link.href)?.name ?? routeByPath(link.href)?.title ?? link.href;
}

function muted(link: NavLink): boolean {
  const key = link.feature ?? featureByPath(link.href)?.key;
  const item = key ? featureByKey(key) : undefined;
  const route = routeByPath(link.href);
  if (item?.status === "planned" || item?.status === "deciding") return true;
  return route?.kind === "stub" && route.phase !== "launch";
}

export function MenuLink({ link, pathname }: { link: NavLink; pathname: string }) {
  const key = link.feature ?? featureByPath(link.href)?.key;
  const quiet = muted(link);
  return (
    <a
      href={link.href}
      aria-current={pathname === link.href ? "page" : undefined}
      aria-label={link.ariaLabel}
      {...(link.goal ? eventAttrs(link.goal) : {})}
      className="block px-2 py-1.5 text-sm hover:bg-muted"
    >
      <span className="flex flex-wrap items-center gap-2">
        <span className={cn("font-medium", quiet && "text-muted-foreground")}>{labelFor(link)}</span>
        {key ? <StatusBadge feature={key} /> : null}
      </span>
      {link.note ? <span className="mt-0.5 block text-xs text-muted-foreground">{link.note}</span> : null}
    </a>
  );
}

export function MenuPanel({ menu, pathname, wide = false }: { menu: MegaMenuData; pathname: string; wide?: boolean }) {
  return (
    <div className={wide ? "w-[min(60rem,calc(100vw-2rem))] p-4" : undefined}>
      <div className={cn("grid gap-4", wide && "lg:grid-cols-4")}>
        {menu.columns.map((column) => (
          <div key={column.heading}>
            <p className="mb-2 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{column.heading}</p>
            <ul>
              {column.links.map((link) => (
                <li key={`${column.heading}-${link.href}-${link.label ?? ""}`}>
                  <MenuLink link={link} pathname={pathname} />
                </li>
              ))}
            </ul>
          </div>
        ))}
        <div>
          <p className="mb-2 px-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">Featured</p>
          <a href={menu.featured.href} className="block bg-muted p-3">
            <span className="font-medium">{menu.featured.title}</span>
            <span className="mt-1 block text-sm text-muted-foreground">{menu.featured.note}</span>
          </a>
        </div>
      </div>
      {menu.bottom ? (
        <ul className="mt-4 flex flex-wrap gap-2 border-t border-border pt-3">
          {menu.bottom.map((link) => (
            <li key={link.href}>
              <MenuLink link={link} pathname={pathname} />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
