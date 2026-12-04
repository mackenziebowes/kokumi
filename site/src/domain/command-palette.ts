export type CommandGroupId = "Navigate" | "Inspect" | "CLI";

export type CommandAction =
  | { kind: "navigate"; href: string }
  | { kind: "copy"; command: string };

export interface CommandItem {
  id: string;
  group: CommandGroupId;
  label: string;
  hint: string;
  keywords: string[];
  action: CommandAction;
}

export interface PaletteState {
  open: boolean;
  query: string;
  activeIndex: number;
  copiedId: string | null;
}

export type PaletteEvent =
  | { type: "open" }
  | { type: "close" }
  | { type: "toggle" }
  | { type: "query"; query: string }
  | { type: "move"; delta: -1 | 1; count: number }
  | { type: "copied"; id: string }
  | { type: "clearCopied" };

export const paletteInitial: PaletteState = {
  open: false,
  query: "",
  activeIndex: 0,
  copiedId: null,
};

export function paletteReduce(state: PaletteState, event: PaletteEvent): PaletteState {
  switch (event.type) {
    case "open":
      return { ...state, open: true, activeIndex: 0 };
    case "close":
      return { ...state, open: false, query: "", activeIndex: 0 };
    case "toggle":
      return state.open
        ? { ...state, open: false, query: "", activeIndex: 0 }
        : { ...state, open: true, activeIndex: 0 };
    case "query":
      return { ...state, query: event.query, activeIndex: 0 };
    case "move": {
      if (event.count <= 0) return { ...state, activeIndex: 0 };
      const next = (state.activeIndex + event.delta + event.count) % event.count;
      return { ...state, activeIndex: next };
    }
    case "copied":
      return { ...state, copiedId: event.id };
    case "clearCopied":
      return { ...state, copiedId: null };
    default:
      throw new Error(`Unhandled palette event: ${JSON.stringify(event)}`);
  }
}

export function filterCommands(items: readonly CommandItem[], query: string): CommandItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [...items];
  const terms = needle.split(/\s+/);
  return items.filter((item) => {
    const haystack = [item.label, item.hint, item.group, ...item.keywords].join(" ").toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

export const COMMAND_GROUPS: readonly CommandGroupId[] = ["Inspect", "Navigate", "CLI"];

export function groupCommands(items: readonly CommandItem[]): { group: CommandGroupId; items: CommandItem[] }[] {
  return COMMAND_GROUPS
    .map((group) => ({ group, items: items.filter((item) => item.group === group) }))
    .filter((bucket) => bucket.items.length > 0);
}
