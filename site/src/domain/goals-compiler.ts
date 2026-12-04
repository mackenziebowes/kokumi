export type GoalKind = "page_reached" | "component_submitted" | "tool_used";
export type CaptureMode = "beacon_path" | "client_event" | "tool_call" | "server_header";
export type IdempotencyMode = "fresh" | "replay" | "conflict";
export interface GoalTrapFix { label: string; kind: GoalKind; capture: CaptureMode; name: string; target: string }
export interface GoalCompileInput { name: string; kind: GoalKind; target: string; capture: CaptureMode; idempotency?: IdempotencyMode; idempotencyKey?: string }
export type GoalContractResult =
  | ({ valid: true; step1Title: string; step1Body: string; step2Title: string; step2Body: string; step3Title: string; step3Body: string; cliAddCommand: string; curlCommand: string; readEndpoint: string; d1Table: string; writeStatus: 200 | 409; writeHeaders: string[]; writeResponseJson: string } & Required<GoalCompileInput>)
  | { valid: false; error: string; trapReason?: string; suggestedName?: string; fixes: GoalTrapFix[] };

const HDR = /^[A-Za-z0-9_.:-]{1,80}$/;
const hdr = (s: string) => s.replace(/[^A-Za-z0-9_.:-]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 80) || "goal_submitted";
const fix = (label: string, kind: GoalKind, capture: CaptureMode, name: string, target: string): GoalTrapFix => ({ label, kind, capture, name, target });
const fail = (error: string, trapReason?: string, fixes: GoalTrapFix[] = [], suggestedName?: string): GoalContractResult =>
  ({ valid: false, error, trapReason, suggestedName, fixes });

export function compileGoalContract(i: GoalCompileInput): GoalContractResult {
  const n = i.name.trim(), t = i.target.trim(), { kind: k, capture: c } = i;
  if (!n || [...n].length > 80) return fail("goal name must be 1..=80 chars");
  if (c === "server_header" && !HDR.test(n)) {
    const f = hdr(n);
    return fail("server_header name must match ^[A-Za-z0-9_.:-]{1,80}$", "src/goal_header.rs drops invalid chars.", [fix(`Use "${f}"`, k, c, f, f)], f);
  }
  if (!t || [...t].length > 200) return fail("goal target must be 1..=200 chars");
  if (k === "page_reached") {
    if (!t.startsWith("/") || t.startsWith("//")) {
      const p = `/${t.replace(/^\/+/, "").split(/[?#]/)[0] || "thanks"}`;
      return fail("page_reached target must start with / (not //)", "src/write/goals.rs requires /path.", [fix(`Use "${p}"`, k, "beacon_path", n, p)]);
    }
    if (t.includes("?") || t.includes("#")) {
      const b = t.split(/[?#]/)[0]!.replace(/\/+$/, ""), thx = b.endsWith("/thanks") ? b : `${b}/thanks`, h = hdr(n);
      return fail("page_reached targets cannot contain ? or #", "/api/hit (src/page.rs) strips ? and #.", [
        fix(`Use ${thx}`, "page_reached", "beacon_path", n, thx),
        fix("window.kokumi.event", "component_submitted", "client_event", n, h),
        fix("x-kokumi-goal", "component_submitted", "server_header", h, h),
      ]);
    }
  }
  const m = i.idempotency ?? "fresh", key = (i.idempotencyKey ?? "").trim() || `kkm-goal-1733097600-${hdr(n).slice(0, 24)}`;
  const [tbl, api] = c === "beacon_path" ? ["views", "/api/v1/views"] : c === "tool_call" ? ["tool_events", "/api/v1/tools"] : ["component_events", "/api/v1/components"];
  const [step1Title, step1Body, step2Title, s2] = {
    beacon_path: ["1. /api/hit", `POST /api/hit (assets/visit.js) for "${t}".`, "2. Normalize", "src/page.rs strips ?/# -> views"],
    client_event: ["1. Client event", `window.kokumi.event("${t}", { kind: "submitted" }) / <meta name="kokumi:event">`, "2. Parse", `src/page.rs -> component_events (${t})`],
    tool_call: ["1. Tool call", `src/tool.rs -> tool_events ("${t}").`, "2. Log tool", "src/tool/record.rs -> tool_events"],
    server_header: ["1. x-kokumi-goal", `Origin sets x-kokumi-goal: ${n}.`, "2. Strip & batch", "src/goal_header.rs strips header + ctx.wait_until -> component_events"],
  }[c];
  const goal = { name: n, kind: k, target: t }, raw = JSON.stringify(goal).replace(/'/g, "'\\''");
  return {
    valid: true, name: n, kind: k, target: t, capture: c, idempotency: m, idempotencyKey: key, step1Title, step1Body, step2Title,
    step2Body: `${s2}; src/write.rs checks idempotency_keys (${m}) + goals.`,
    step3Title: `3. D1 (${tbl}, goals)`,
    step3Body: `${tbl} + goals; GET /api/v1/goals returns rules (not conversion joins), read ${api}.`,
    cliAddCommand: `kokumi goal add ${n} --kind ${k} --target ${t} --idempotency-key ${key} --dry-run`,
    curlCommand: `curl -X POST https://site.example/api/v1/goals -H "Authorization: Bearer $WRITE_TOKEN" -H "Content-Type: application/json" -H "Idempotency-Key: ${key}" -d '${raw}'`,
    readEndpoint: `GET /api/v1/goals + GET ${api}`, d1Table: tbl, writeStatus: m === "conflict" ? 409 : 200,
    writeHeaders: m === "replay" ? ["x-idempotent-replay: true"] : [],
    writeResponseJson: JSON.stringify(m === "conflict" ? { error: "idempotency_conflict", message: "idempotency key used for another route" } : { goal, created_at: 1733097600000 }, null, 2),
  };
}
