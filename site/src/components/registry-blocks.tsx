import { featureGroups } from "../domain/feature";
import { featureStatuses, statusLabel } from "../domain/status";
import { features, groupLabel } from "../content/features";
import { site } from "../content/site";
import { StatusBadge } from "./status-badge";

export function RegistryBlocks({ path }: { path: string }) {
  const blocks: Record<string, () => React.ReactNode> = {
    "/product": () => <FeatureGroups />,
    "/roadmap": () => <Roadmap />,
    "/demo": () => <p data-demo-source={site.demoSource}>Fixture data. No read token in the browser.</p>,
  };
  return blocks[path]?.() ?? null;
}

function FeatureGroups() {
  return (
    <div className="grid gap-8">
      {featureGroups.map((group) => (
        <section key={group}>
          <h2 className="mb-3 text-lg font-semibold">{groupLabel[group]}</h2>
          <ul className="grid gap-4">
            {features.filter((item) => item.group === group).map((item) => (
              <li key={item.key} className="grid gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <a href={item.path} className="font-medium">{item.name}</a>
                  <StatusBadge feature={item.key} />
                </span>
                <p className="text-sm text-muted-foreground">{item.oneLiner}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Roadmap() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {featureStatuses.map((status) => (
        <section key={status}>
          <h2 className="mb-3 text-lg font-semibold">{statusLabel[status]}</h2>
          <ul className="grid gap-2">
            {features.filter((item) => item.status === status).map((item) => (
              <li key={item.key} className="flex flex-wrap items-center gap-2">
                <a href={item.path}>{item.name}</a>
                <StatusBadge feature={item.key} />
                {item.prUrl ? <a href={item.prUrl}>Pull request</a> : null}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
