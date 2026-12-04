export type CodexBadgeTone = "verified" | "human" | "claimed" | "alert" | "neutral";

export type CodexAudience = "human" | "agent";

export interface CodexLink {
  readonly id: string;
  readonly label: string;
}

export interface CodexEntry {
  readonly id: string;
  readonly code: string;
  readonly tone: CodexBadgeTone;
  readonly symbol: string;
  readonly trigger: string;
  readonly meaning: string;
  readonly nextMove: string;
  readonly humanCmd: string;
  readonly agentDirective: string;
  readonly linksTo?: readonly CodexLink[];
}

export interface CodexGroup {
  readonly id: string;
  readonly heading: string;
  readonly intro?: string;
  readonly entries: readonly CodexEntry[];
}

export interface CodexState {
  readonly audience: CodexAudience;
  readonly query: string;
  readonly expandedId: string | null;
}

export type CodexEvent =
  | { type: "toggle"; id: string }
  | { type: "jump"; id: string }
  | { type: "set_audience"; audience: CodexAudience }
  | { type: "set_query"; query: string }
  | { type: "sync_hash"; hash: string };

export function findCodexEntry(
  groups: readonly CodexGroup[],
  id: string,
): CodexEntry | undefined {
  for (const group of groups) {
    const hit = group.entries.find((e) => e.id === id);
    if (hit) return hit;
  }
  return undefined;
}

export function entryMatchesQuery(entry: CodexEntry, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    entry.id.toLowerCase().includes(q) ||
    entry.code.toLowerCase().includes(q) ||
    entry.symbol.toLowerCase().includes(q) ||
    entry.trigger.toLowerCase().includes(q) ||
    entry.meaning.toLowerCase().includes(q) ||
    entry.nextMove.toLowerCase().includes(q)
  );
}

export function filterCodexEntries(
  entries: readonly CodexEntry[],
  query: string,
): readonly CodexEntry[] {
  if (!query.trim()) return entries;
  return entries.filter((entry) => entryMatchesQuery(entry, query));
}

export function codexInitial(
  groups: readonly CodexGroup[],
  initialHash?: string,
): CodexState {
  const clean = initialHash?.replace(/^#/, "") ?? "";
  const hit = clean ? findCodexEntry(groups, clean) : undefined;
  return {
    audience: "human",
    query: "",
    expandedId: hit ? hit.id : null,
  };
}

export function reduceCodex(
  state: CodexState,
  event: CodexEvent,
  groups: readonly CodexGroup[],
): CodexState {
  switch (event.type) {
    case "toggle": {
      if (!findCodexEntry(groups, event.id)) return state;
      return {
        ...state,
        expandedId: state.expandedId === event.id ? null : event.id,
      };
    }
    case "jump": {
      const hit = findCodexEntry(groups, event.id);
      if (!hit) return state;
      const keepQuery = entryMatchesQuery(hit, state.query);
      return {
        ...state,
        query: keepQuery ? state.query : "",
        expandedId: hit.id,
      };
    }
    case "set_audience":
      return state.audience === event.audience
        ? state
        : { ...state, audience: event.audience };
    case "set_query":
      return { ...state, query: event.query };
    case "sync_hash": {
      const clean = event.hash.replace(/^#/, "");
      const hit = clean ? findCodexEntry(groups, clean) : undefined;
      if (!hit) return state;
      const keepQuery = entryMatchesQuery(hit, state.query);
      return {
        ...state,
        query: keepQuery ? state.query : "",
        expandedId: hit.id,
      };
    }
    default:
      throw new Error(`Unhandled codex event: ${JSON.stringify(event)}`);
  }
}

export function codexGroupToMarkdown(group: CodexGroup): string {
  const esc = (cell: string) => cell.replaceAll("|", "\\|");
  const lines: string[] = [];
  if (group.intro) {
    lines.push(group.intro, "");
  }
  lines.push(
    "| Code | Symbol | Trigger | Meaning | Next move |",
    "| --- | --- | --- | --- | --- |",
  );
  for (const e of group.entries) {
    const links = e.linksTo?.length
      ? ` Refs: ${e.linksTo.map((l) => `#${l.id}`).join(", ")}`
      : "";
    lines.push(
      `| ${esc(e.code)} | ${esc(e.symbol)} | ${esc(e.trigger)} | ${esc(e.meaning)} | ${esc(e.nextMove + links)} |`,
    );
  }
  return lines.join("\n");
}
