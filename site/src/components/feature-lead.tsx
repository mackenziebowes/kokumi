import { featureByKey } from "../content/features";
import { StatusBadge } from "./status-badge";

export function FeatureLead({ feature }: { feature: string }) {
  const item = featureByKey(feature);
  return (
    <div className="mt-3 grid justify-items-start gap-2">
      <StatusBadge feature={item.key} />
      <p>{item.oneLiner}</p>
      {item.statusNote ? <p className="text-sm text-muted-foreground">{item.statusNote}</p> : null}
      {item.prUrl ? <p className="text-sm"><a href={item.prUrl}>Pull request</a></p> : null}
    </div>
  );
}
