import { describe, expect, test } from "bun:test";
import { buildDataHealthWorkbench, simulateDataHealth, type HealthSimInput } from "./data-health-workbench";

const base: HealthSimInput = {
  browserEdgeHits: 240,
  recentViews: 190,
  hoursSinceLast: 1,
  canaryOk: true,
  d1WritesPct: 12,
  droppedWrites: 0,
  truncated: false,
};

describe("data-health-workbench", () => {
  test("buildDataHealthWorkbench exposes 4 presets and defaults to Nov 25 outage", () => {
    const wb = buildDataHealthWorkbench();
    expect(wb.presets.map((p) => p.id)).toEqual(["nov-25-outage", "quiet-sunday", "d1-near-limit", "canary-drift"]);
    expect(wb.defaults).toEqual(wb.presets[0].input);
    const nov25 = simulateDataHealth(wb.defaults);
    expect(nov25.state).toBe("no_beacons");
    expect(nov25.exitCode).toBe(3);
    expect(nov25.exitName).toBe("health_alert");
    expect(nov25.bannerState).toBe("alert");
    expect(nov25.nextCommand).toBe("kokumi verify --path /");
  });

  test("separates quiet Sunday from broken beacons using browserEdgeHits", () => {
    const quiet = simulateDataHealth({ ...base, browserEdgeHits: 0, recentViews: 0, hoursSinceLast: null });
    expect(quiet.state).toBe("quiet_site");
    expect(quiet.exitCode).toBe(0);
    expect(quiet.bannerState).toBe("ok");

    const quietStale = simulateDataHealth({ ...base, browserEdgeHits: 0, hoursSinceLast: 36 });
    expect(quietStale.state).toBe("quiet_site");
    expect(quietStale.exitCode).toBe(0);

    const stale = simulateDataHealth({ ...base, browserEdgeHits: 85, hoursSinceLast: 30 });
    expect(stale.state).toBe("stale_beacon");
    expect(stale.exitCode).toBe(3);
    expect(stale.bannerState).toBe("alert");
  });

  test("enforces precedence: limit_exhausted > near_limit > write_drop > canary > beacon > truncated > healthy", () => {
    const exhausted = simulateDataHealth({ ...base, d1WritesPct: 95, droppedWrites: 4, canaryOk: false, recentViews: 0 });
    expect(exhausted.state).toBe("limit_exhausted");
    expect(exhausted.exitCode).toBe(5);
    expect(exhausted.exitName).toBe("limit");
    expect(exhausted.bannerState).toBe("alert");
    expect(exhausted.gauges[0].level).toBe("limit_reached");

    const near = simulateDataHealth({ ...base, d1WritesPct: 82, droppedWrites: 4, canaryOk: false });
    expect(near.state).toBe("near_limit");
    expect(near.exitCode).toBe(5);
    expect(near.exitName).toBe("limit");
    expect(near.bannerState).toBe("warn");
    expect(near.gauges[0]).toEqual({ resource: "d1_writes_today", used: 82000, limit: 100000, pct: 82, level: "near_limit" });

    const dropped = simulateDataHealth({ ...base, droppedWrites: 3, canaryOk: false });
    expect(dropped.state).toBe("write_drop_detected");
    expect(dropped.exitCode).toBe(3);
    expect(dropped.bannerState).toBe("alert");

    const canary = simulateDataHealth({ ...base, canaryOk: false, recentViews: 0 });
    expect(canary.state).toBe("canary_drift");
    expect(canary.exitCode).toBe(3);
    expect(canary.canaryChecked).toBe(5);
    expect(canary.canaryFailures).toEqual(["verified_gptbot: expected verified-agent, got claimed-agent"]);

    const trunc = simulateDataHealth({ ...base, truncated: true });
    expect(trunc.state).toBe("truncated_data");
    expect(trunc.exitCode).toBe(0);
    expect(JSON.parse(trunc.cliEnvelopeJson).warnings).toEqual(["Views response hit the 5,000-row API cap (truncated: true)."]);

    const healthy = simulateDataHealth(base);
    expect(healthy.state).toBe("healthy");
    expect(healthy.exitCode).toBe(0);
    expect(healthy.bannerState).toBe("ok");
  });

  test("formats workerJson and cliEnvelopeJson with official free-plan limits", () => {
    const res = simulateDataHealth({ ...base, d1WritesPct: 75 });
    const worker = JSON.parse(res.workerJson);
    const cli = JSON.parse(res.cliEnvelopeJson);
    expect(worker.canary).toEqual({ ok: true, checked: 5, failures: [] });
    expect(worker.limits.level).toBe("near_limit");
    expect(worker.limits.gauges.map((g: { limit: number }) => g.limit)).toEqual([100000, 524288000, 100000]);
    expect(cli.schema_version).toBe(1);
    expect(cli.command).toBe("health");
    expect(cli.data.state).toBe("near_limit");
    expect(cli.next).toEqual(["kokumi health --site main", "kokumi describe"]);
  });
});
