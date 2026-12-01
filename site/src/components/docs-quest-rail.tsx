import { ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { createLocalQuestStorage, QUEST_CHANGE_EVENT } from "../adapters/local-quest-storage";
import { docNodes } from "../content/docs-quest-data";
import { buildAgentHandoff, initialQuestState, parseQuestState, type QuestState } from "../domain/docs-quest";
import { QuestNavContent } from "./docs-quest-nav";

export function DocsQuestRail({ currentPath }: { currentPath: string }) {
  const [quest, setQuest] = useState<QuestState>(initialQuestState);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const storage = createLocalQuestStorage();
    const sync = () => setQuest(parseQuestState(storage.read()));
    sync();
    window.addEventListener(QUEST_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(QUEST_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  async function onCopyRemaining() {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://kokumi.dev";
    const text = buildAgentHandoff(quest, origin);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  const activeNode = docNodes.find((n) => n.path === currentPath);
  const activeLabel = activeNode
    ? activeNode.kind === "quest"
      ? `${String(activeNode.step).padStart(2, "0")} ${activeNode.title}`
      : activeNode.title
    : "Documentation";

  return (
    <>
      <details className="rounded-xl border border-border bg-[var(--washi-card)] lg:hidden">
        <summary className="flex cursor-pointer items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-[var(--sumi)]">
          <span>{activeLabel}</span>
          <ChevronDown className="size-4 text-[var(--sumi-muted)]" aria-hidden="true" />
        </summary>
        <div className="border-t border-border p-3">
          <QuestNavContent currentPath={currentPath} quest={quest} copied={copied} onCopyRemaining={onCopyRemaining} />
        </div>
      </details>

      <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start">
        <nav aria-label="Documentation">
          <QuestNavContent currentPath={currentPath} quest={quest} copied={copied} onCopyRemaining={onCopyRemaining} />
        </nav>
      </aside>
    </>
  );
}
