import { childrenOf, trail } from "../content/routes";
import { pageLinks } from "../content/links";

export function Breadcrumbs({ path }: { path: string }) {
  const crumbs = trail(path);
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <ol className="flex flex-wrap gap-2 text-sm text-muted-foreground">
        {crumbs.map((crumb, index) => (
          <li key={crumb.path} className="flex gap-2">
            {index > 0 ? <span aria-hidden="true">/</span> : null}
            {index === crumbs.length - 1 ? (
              <span aria-current="page">{crumb.title}</span>
            ) : (
              <a href={crumb.path}>{crumb.title}</a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function RouteLists({ path }: { path: string }) {
  const children = childrenOf(path);
  const extras = pageLinks[path] ?? [];
  if (!children.length && !extras.length) return null;
  return (
    <nav aria-label="In this section" className="mt-10 border-t border-border pt-6">
      <h2 className="mb-3 text-sm font-semibold text-muted-foreground">In this section</h2>
      <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
        {children.map((route) => (
          <li key={route.path}>
            <a href={route.path} className="underline-offset-4 hover:underline">{route.title}</a>
          </li>
        ))}
        {extras.map((link) => (
          <li key={link.href}>
            <a href={link.href} className="underline-offset-4 hover:underline">{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
