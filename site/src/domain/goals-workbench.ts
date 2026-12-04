import {
  compileGoalContract,
  type CaptureMode,
  type GoalCompileInput,
  type GoalContractResult,
  type GoalKind,
  type GoalTrapFix,
  type IdempotencyMode,
} from "./goals-compiler";

export {
  compileGoalContract,
  type CaptureMode,
  type GoalCompileInput,
  type GoalContractResult,
  type GoalKind,
  type GoalTrapFix,
  type IdempotencyMode,
};

export interface GoalPreset {
  id: string;
  label: string;
  name: string;
  kind: GoalKind;
  target: string;
  capture: CaptureMode;
  badge: string;
  isTrap?: boolean;
}

export interface GoalsWorkbenchData {
  presets: readonly GoalPreset[];
  registryJson: string;
}

const PRESETS: readonly GoalPreset[] = [
  {
    id: "server-header",
    label: "Server header",
    name: "contact_submitted",
    kind: "component_submitted",
    target: "contact_submitted",
    capture: "server_header",
    badge: "x-kokumi-goal",
  },
  {
    id: "thanks-page",
    label: "Dedicated thanks page",
    name: "waitlist_thanks",
    kind: "page_reached",
    target: "/waitlist/thanks",
    capture: "beacon_path",
    badge: "page_reached",
  },
  {
    id: "tool-call",
    label: "Tool invocation",
    name: "roi_calc",
    kind: "tool_used",
    target: "roi_calculator",
    capture: "tool_call",
    badge: "tool_used",
  },
  {
    id: "query-trap",
    label: "Query string trap",
    name: "contact_sent",
    kind: "page_reached",
    target: "/contact?sent=1",
    capture: "beacon_path",
    badge: "Trap: ?sent=1",
    isTrap: true,
  },
];

export function buildGoalsWorkbench(): GoalsWorkbenchData {
  const goals = PRESETS.filter((p) => !p.isTrap).map((p, i) => ({
    name: p.name,
    kind: p.kind,
    target: p.target,
    created_at: 1733097600000 - i * 60_000,
  }));
  return {
    presets: PRESETS,
    registryJson: JSON.stringify({ goals }, null, 2),
  };
}
