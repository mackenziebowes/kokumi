import { statusLabel } from "../domain/status";
import { featureByKey } from "../content/features";

export function StatusBadge({ feature }: { feature: string }) {
  const item = featureByKey(feature);
  return (
    <span className={`status-badge status-${item.status}`} data-status={item.status}>
      {statusLabel[item.status]}
    </span>
  );
}
