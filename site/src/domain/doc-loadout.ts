import type { BriefingIoPort } from "../ports/briefing-io";

export type DocPath =
  | "/docs/quickstart"
  | "/docs/cli"
  | "/docs/self-hosting"
  | "/docs/api"
  | "/docs/data-and-privacy";

export type LoadoutItemId = string;

export type LoadoutItem = {
  id: LoadoutItemId;
  label: string;
  skipHint: string;
};

export type LoadoutScope =
  | { kind: "none"; label: string }
  | { kind: "read"; label: string }
  | { kind: "write-then-handover"; label: string }
  | { kind: "scoped-bearer"; label: string };

export type DoneGate = {
  command: string;
  expect: string;
};

export type LoadoutSpec = {
  path: DocPath;
  mission: string;
  items: readonly LoadoutItem[];
  scope: LoadoutScope;
  doneGate: DoneGate;
  guardrails: readonly string[];
};

export type LoadoutItemState = "need" | "have";
export type LoadoutSelection = Readonly<Record<LoadoutItemId, LoadoutItemState>>;

export type BriefingCopyState =
  | { kind: "idle" }
  | { kind: "fetching"; startedAt: number }
  | { kind: "copied"; source: "live-md" | "fallback-md"; tokens: number }
  | { kind: "failed"; reason: "clipboard-denied" | "clipboard-unavailable" };

export type BriefingCopyEvent =
  | { type: "COPY_REQUESTED"; now: number }
  | { type: "COPY_SUCCEEDED"; source: "live-md" | "fallback-md"; tokens: number }
  | { type: "COPY_FAILED"; reason: "clipboard-denied" | "clipboard-unavailable" }
  | { type: "RESET" };

export function initialSelection(spec: LoadoutSpec): LoadoutSelection {
  const out: Record<LoadoutItemId, LoadoutItemState> = {};
  for (const item of spec.items) out[item.id] = "need";
  return out;
}

export function toggleLoadoutItem(sel: LoadoutSelection, id: LoadoutItemId): LoadoutSelection {
  if (!(id in sel)) return sel;
  return { ...sel, [id]: sel[id] === "have" ? "need" : "have" };
}

export function nextBriefingState(state: BriefingCopyState, event: BriefingCopyEvent): BriefingCopyState {
  switch (event.type) {
    case "COPY_REQUESTED":
      return state.kind === "fetching" ? state : { kind: "fetching", startedAt: event.now };
    case "COPY_SUCCEEDED":
      return { kind: "copied", source: event.source, tokens: event.tokens };
    case "COPY_FAILED":
      return { kind: "failed", reason: event.reason };
    case "RESET":
      return { kind: "idle" };
    default:
      throw new Error(`Unhandled briefing event: ${JSON.stringify(event)}`);
  }
}

export function estimateTokens(text: string): number {
  return Math.max(1, Math.ceil(text.length / 4));
}

export function formatTokens(tokens: number): string {
  return tokens >= 1000 ? `${(tokens / 1000).toFixed(1)}k tok` : `${tokens} tok`;
}

export function compileAgentBriefing(input: {
  spec: LoadoutSpec;
  selection: LoadoutSelection;
  markdown: string;
  origin: string;
}): string {
  const { spec, selection, markdown, origin } = input;
  const cleanOrigin = origin.replace(/\/$/, "");
  const have = spec.items.filter((i) => selection[i.id] === "have");
  const need = spec.items.filter((i) => selection[i.id] !== "have");

  const haveLine = have.length
    ? `Already have (skip setup for): ${have.map((i) => `${i.label} (${i.skipHint})`).join("; ")}`
    : "Already have (skip setup for): none";
  const needLine = need.length
    ? `Still needed: ${need.map((i) => i.label).join(", ")}`
    : "Still needed: none (proceed directly to verification)";

  return [
    `# Agent Briefing: ${spec.path}`,
    `Mission: ${spec.mission}`,
    `Canonical Markdown: ${cleanOrigin}${spec.path}.md`,
    `Index: ${cleanOrigin}/llms.txt`,
    "",
    "## Operator State",
    `- ${haveLine}`,
    `- ${needLine}`,
    "",
    "## Scope & Guardrails",
    `- Scope: ${spec.scope.label}`,
    ...spec.guardrails.map((g) => `- ${g}`),
    "",
    "## Done Gate",
    `- Run \`${spec.doneGate.command}\` and verify \`${spec.doneGate.expect}\`.`,
    "",
    "---",
    "",
    markdown.trimEnd(),
    "",
  ].join("\n");
}

export async function executeBriefingCopy(
  port: BriefingIoPort,
  params: { spec: LoadoutSpec; selection: LoadoutSelection; fallbackMarkdown: string; origin: string },
): Promise<BriefingCopyEvent> {
  const mdPath = `${params.spec.path}.md`;
  const fetched = await port.fetchMarkdownTwin(mdPath);
  const markdown = fetched.ok ? fetched.markdown : params.fallbackMarkdown;
  const source: "live-md" | "fallback-md" = fetched.ok ? "live-md" : "fallback-md";
  const envelope = compileAgentBriefing({
    spec: params.spec,
    selection: params.selection,
    markdown,
    origin: params.origin,
  });
  const clip = await port.writeClipboard(envelope);
  if (!clip.ok) return { type: "COPY_FAILED", reason: clip.reason };
  return { type: "COPY_SUCCEEDED", source, tokens: estimateTokens(envelope) };
}
