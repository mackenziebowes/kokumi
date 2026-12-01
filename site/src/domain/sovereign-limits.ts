export type GuardLoad = "quiet" | "spike" | "shed";

export type GuardEvent =
  | { type: "select"; load: GuardLoad }
  | { type: "step"; dir: 1 | -1 };

export const GUARD_LOADS: readonly GuardLoad[] = ["quiet", "spike", "shed"];

export function reduceGuard(cur: GuardLoad, ev: GuardEvent): GuardLoad {
  if (ev.type === "select") return ev.load;
  const idx = GUARD_LOADS.indexOf(cur);
  return GUARD_LOADS[(idx + ev.dir + GUARD_LOADS.length) % GUARD_LOADS.length];
}

export interface SovereignQuota {
  verifiedAt: string;
  reqLimit: number;
  readLimit: number;
  writeLimit: number;
  storageMb: number;
}

export interface GuardScenario {
  id: GuardLoad;
  tabLabel: string;
  reqPerDay: number;
  reqPct: number;
  writesPerDay: number;
  writePct: number;
  status: "NOMINAL" | "SOFT WARN" | "HARD SHED · EXIT 5";
  bill: "$0.00";
  behavior: string;
}

export function guardScenario(load: GuardLoad, quota: SovereignQuota): GuardScenario {
  const specs: Record<GuardLoad, { label: string; reqFrac: number; writeFrac: number; status: GuardScenario["status"]; behavior: string }> = {
    quiet: {
      label: "Quiet blog",
      reqFrac: 0.04,
      writeFrac: 0.03,
      status: "NOMINAL",
      behavior: "All edge counts, D1 views, and geo totals stored inside 4% of your daily free allocation.",
    },
    spike: {
      label: "Viral post",
      reqFrac: 0.82,
      writeFrac: 0.81,
      status: "SOFT WARN",
      behavior: "Crosses 80% threshold: health surface flags a soft warning while keeping every write intact.",
    },
    shed: {
      label: "HN front page",
      reqFrac: 0.97,
      writeFrac: 0.96,
      status: "HARD SHED · EXIT 5",
      behavior: "Above 95%: Worker drops non-essential writes before paid billing triggers and exits 5 in CLI.",
    },
  };
  const s = specs[load];
  return {
    id: load,
    tabLabel: s.label,
    reqPerDay: Math.round(quota.reqLimit * s.reqFrac),
    reqPct: Math.round(s.reqFrac * 100),
    writesPerDay: Math.round(quota.writeLimit * s.writeFrac),
    writePct: Math.round(s.writeFrac * 100),
    status: s.status,
    bill: "$0.00",
    behavior: s.behavior,
  };
}
