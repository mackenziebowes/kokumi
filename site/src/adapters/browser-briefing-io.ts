import type { BriefingIoPort, ClipboardResult, TwinFetchResult } from "../ports/briefing-io";

export function createBrowserBriefingIo(): BriefingIoPort {
  return {
    async fetchMarkdownTwin(mdPath: string): Promise<TwinFetchResult> {
      if (typeof fetch !== "function") return { ok: false };
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 2500);
      try {
        const res = await fetch(mdPath, {
          headers: { accept: "text/markdown, text/plain" },
          signal: controller.signal,
        });
        if (!res.ok) return { ok: false };
        const text = await res.text();
        return text.trim().length > 0 ? { ok: true, markdown: text } : { ok: false };
      } catch {
        return { ok: false };
      } finally {
        clearTimeout(timer);
      }
    },

    async writeClipboard(text: string): Promise<ClipboardResult> {
      if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
        return { ok: false, reason: "clipboard-unavailable" };
      }
      try {
        await navigator.clipboard.writeText(text);
        return { ok: true };
      } catch {
        return { ok: false, reason: "clipboard-denied" };
      }
    },
  };
}
