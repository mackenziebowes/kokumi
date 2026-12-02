import { useCallback, useEffect, useReducer, useRef } from "react";
import { createAgent, registerTools } from "@ui-sdk/react/agent";
import { Dialog, DialogBackdrop, DialogContent, DialogDescription, DialogTitle } from "@ui-sdk/react/dialog";
import { COMMAND_ITEMS } from "../content/command-items";
import { paletteInitial, paletteReduce } from "../domain/command-palette";
import { writeClipboard } from "../lib/use-copy";
import { CommandPaletteBody } from "./command-list";

const BY_ID = new Map(COMMAND_ITEMS.map((item) => [item.id, item]));

export function CommandPalette({ initialOpen = false }: { initialOpen?: boolean }) {
  const [state, dispatch] = useReducer(paletteReduce, { ...paletteInitial, open: initialOpen });
  const copyTimer = useRef<number | null>(null);

  const runAction = useCallback((id: string) => {
    const item = BY_ID.get(id);
    if (!item) return;
    if (item.action.kind === "navigate") {
      dispatch({ type: "close" });
      window.location.assign(item.action.href);
      return;
    }
    const text = item.action.command;
    void writeClipboard(text);
    dispatch({ type: "copied", id: item.id });
    if (copyTimer.current) window.clearTimeout(copyTimer.current);
    copyTimer.current = window.setTimeout(() => dispatch({ type: "clearCopied" }), 1800);
  }, []);

  useEffect(() => {
    const agent = createAgent();
    const unregister = registerTools(agent, { allow: (step) => !step.confirm });
    (window as Window & { __kokumiAgent?: unknown }).__kokumiAgent = agent;
    if (new URLSearchParams(window.location.search).get("cmd") === "open") {
      dispatch({ type: "open" });
    }
    const onOpenEvent = () => dispatch({ type: "open" });
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        dispatch({ type: "toggle" });
      }
    };
    window.addEventListener("kokumi:open-command", onOpenEvent);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      unregister();
      window.removeEventListener("kokumi:open-command", onOpenEvent);
      window.removeEventListener("keydown", onKeyDown);
      if (copyTimer.current) window.clearTimeout(copyTimer.current);
    };
  }, []);

  return (
    <Dialog open={state.open} onOpenChange={(open) => dispatch({ type: open ? "open" : "close" })}>
      <DialogBackdrop className="fixed inset-0 z-50 bg-black/68 backdrop-blur-sm" />
      <DialogContent className="fixed top-[10vh] left-1/2 z-50 w-[calc(100%-1.5rem)] max-w-[40rem] -translate-x-1/2 overflow-hidden border border-[var(--basalt-hair)] bg-[var(--basalt)] text-[var(--basalt-ink)] shadow-2xl outline-none">
        <DialogTitle className="sr-only">Kokumi observatory command palette</DialogTitle>
        <DialogDescription className="sr-only">
          Jump to live telemetry views, documentation routes, or copy kokumi CLI commands.
        </DialogDescription>
        <CommandPaletteBody
          query={state.query}
          copiedId={state.copiedId}
          onQueryChange={(query) => dispatch({ type: "query", query })}
          onAction={runAction}
        />
      </DialogContent>
    </Dialog>
  );
}
