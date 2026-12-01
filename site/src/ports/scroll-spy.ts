export type ScrollSpySignal =
  | { type: "intersect"; id: string; isIntersecting: boolean }
  | { type: "scroll_edge"; atBottom: boolean };

export interface ScrollSpyPort {
  observe(ids: readonly string[], onSignal: (signal: ScrollSpySignal) => void): () => void;
}
