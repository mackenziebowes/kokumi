import { Check, Copy, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { createLocalQuestStorage, QUEST_CHANGE_EVENT } from "../adapters/local-quest-storage";
import {
  buildAgentHandoff,
  initialQuestState,
  parseQuestState,
  questPhase,
  questProgress,
  reduceQuest,
  serializeQuestState,
  type ObjectiveId,
  type QuestAction,
  type QuestState,
} from "../domain/docs-quest";
import { QuickstartObjectiveList } from "./quickstart-objective-list";

export function QuickstartObjectives() {
  const [state, setState] = useState<QuestState>(initialQuestState);
  const [copied, setCopied] = useState(false);

  function commit(action: QuestAction) {
    setState((cur) => {
      const next = reduceQuest(cur, action);
      createLocalQuestStorage().write(serializeQuestState(next));
      return next;
    });
  }

  useEffect(() => {
    const storage = createLocalQuestStorage();
    const sync = () => setState(parseQuestState(storage.read()));
    sync();

    const onCodeCopied = (e: Event) => {
      const id = (e as CustomEvent<{ id?: ObjectiveId }>).detail?.id;
      if (id) commit({ type: "stage_from_copy", id, now: Date.now() });
    };

    window.addEventListener("kokumi:code-copied", onCodeCopied);
    window.addEventListener(QUEST_CHANGE_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("kokumi:code-copied", onCodeCopied);
      window.removeEventListener(QUEST_CHANGE_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const { confirmed, total } = questProgress(state);
  const phase = questPhase(state);
  const pct = Math.round((confirmed / total) * 100);

  async function onCopyRemaining() {
    const origin = typeof window !== "undefined" ? window.location.origin : "https://kokumi.dev";
    const text = buildAgentHandoff(state, origin);
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <section
      aria-label="Quickstart objectives"
      className="grid gap-3 rounded-xl border border-border bg-[var(--washi-card)] p-4"
    >
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
        <div className="flex items-center gap-3">
          <span className="telemetry-num font-mono text-xs font-semibold text-[var(--sumi)]">
            {confirmed}/{total} confirmed
          </span>
          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-[var(--washi)]" aria-hidden="true">
            <div className="h-full bg-[var(--band-verified-ink)] transition-[width] duration-150" style={{ width: `${pct}%` }} />
          </div>
        </div>
        <div className="flex items-center gap-2">
          {phase !== "complete" ? (
            <button
              type="button"
              onClick={onCopyRemaining}
              className="inline-flex min-w-[13.5rem] items-center justify-center gap-1.5 rounded-md border border-border bg-[var(--washi)] px-2.5 py-1 font-mono text-xs text-[var(--sumi)] hover:border-[var(--sumi-muted)]"
            >
              {copied ? <Check className="size-3.5 text-[var(--band-verified-ink)]" aria-hidden="true" /> : <Copy className="size-3.5 text-[var(--sumi-muted)]" aria-hidden="true" />}
              <span>{copied ? "Copied brief" : "Copy remaining for agent"}</span>
            </button>
          ) : null}
          {phase !== "idle" ? (
            <button
              type="button"
              onClick={() => {
                createLocalQuestStorage().clear();
                setState(initialQuestState());
              }}
              aria-label="Reset progress"
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono text-xs text-[var(--sumi-muted)] hover:text-[var(--sumi)]"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          ) : null}
        </div>
      </div>

      <QuickstartObjectiveList
        state={state}
        onToggle={(id) => commit({ type: "toggle_confirm", id, now: Date.now() })}
      />
    </section>
  );
}
