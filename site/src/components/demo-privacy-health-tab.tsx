import type { DemoSnapshot } from "../domain/demo-fixture";
import { computeWindowStats, type DemoWindowDays } from "../domain/demo-observatory";
import { DemoHealthPanel } from "./demo-health-panel";
import { DemoPrivacyPanel } from "./demo-privacy-panel";

export function DemoPrivacyHealthTab({
  snapshot,
  windowDays,
}: {
  snapshot: DemoSnapshot;
  windowDays: DemoWindowDays;
}) {
  const stats = computeWindowStats(snapshot.windows[windowDays]);
  return (
    <div className="grid min-w-0 gap-4">
      <DemoHealthPanel stats={stats} />
      <DemoPrivacyPanel />
    </div>
  );
}
