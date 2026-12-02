import { useEffect, useState } from "react";
import { createLocalQuestStorage, QUEST_CHANGE_EVENT } from "../adapters/local-quest-storage";
import { quickstartObjectives } from "../content/docs-quest-data";
import { buildAgentHandoff, initialQuestState, parseQuestState, questPhase, questProgress, type QuestState } from "../domain/docs-quest";
import { CopyButton } from "./copy-button";

export function DocsHubResume() {
  const [state, setState] = useState<QuestState>(initialQuestState);

  useEffect(() => {
    const storage = createLocalQuestStorage();
    const sync = () => setState(parseQuestState(storage.read()));
    sync();
    window.addEventListener(QUEST_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(QUEST_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const { confirmed, total } = questProgress(state);
  const phase = questPhase(state);
  const next = quickstartObjectives.find((o) => state.objectives[o.id].kind !== "confirmed");

  return (
    <section
      aria-label="Quickstart progress"
      className="grid min-h-14 gap-3 border border-border bg-[var(--washi-card)] px-4 py-3 sm:grid-cols-[auto_minmax(0,1fr)_14rem] sm:items-center"
    >
      <span className="telemetry-num font-mono text-xs font-semibold text-[var(--sumi)]">
        {confirmed}/{total} confirmed
      </span>
      {next ? (
        <a href={`${next.docPath}${next.sectionAnchor}`} className="truncate text-sm font-medium text-[var(--sumi)] underline underline-offset-4">
          Resume: {next.label}
        </a>
      ) : (
        <span className="text-sm text-[var(--sumi)]">Quickstart complete. Run kokumi health to verify.</span>
      )}
      {phase !== "complete" ? (
        <CopyButton
          text={() => buildAgentHandoff(state, window.location.origin)}
          label="Copy remaining for agent"
          copiedLabel="Copied brief"
          className="inline-flex w-full items-center justify-center gap-1.5 border border-border bg-[var(--washi)] px-2.5 py-1.5 font-mono text-xs text-[var(--sumi)] hover:border-[var(--sumi-muted)]"
        />
      ) : (
        <span className="text-center font-mono text-xs text-[var(--sumi-muted)]">All 4 confirmed</span>
      )}
    </section>
  );
}
