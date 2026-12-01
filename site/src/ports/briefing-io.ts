export type TwinFetchResult = { ok: true; markdown: string } | { ok: false };

export type ClipboardResult =
  | { ok: true }
  | { ok: false; reason: "clipboard-denied" | "clipboard-unavailable" };

export interface BriefingIoPort {
  fetchMarkdownTwin(mdPath: string): Promise<TwinFetchResult>;
  writeClipboard(text: string): Promise<ClipboardResult>;
}
