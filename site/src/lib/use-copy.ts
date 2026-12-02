import { useCallback, useEffect, useReducer, useRef } from "react";
import { copyReduce, type CopyState } from "../domain/copy-state";

export async function writeClipboard(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function useCopy(resetMs = 1800): {
  state: CopyState;
  copied: boolean;
  failed: boolean;
  copy: (text: string) => Promise<boolean>;
  reset: () => void;
} {
  const [state, dispatch] = useReducer(copyReduce, "idle");
  const timer = useRef<number | null>(null);

  const clearTimer = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

  const reset = useCallback(() => {
    clearTimer();
    dispatch({ type: "reset" });
  }, [clearTimer]);

  const copy = useCallback(
    async (text: string): Promise<boolean> => {
      clearTimer();
      const ok = await writeClipboard(text);
      dispatch({ type: ok ? "copy_ok" : "copy_failed" });
      timer.current = window.setTimeout(() => {
        dispatch({ type: "reset" });
        timer.current = null;
      }, resetMs);
      return ok;
    },
    [clearTimer, resetMs],
  );

  return {
    state,
    copied: state === "copied",
    failed: state === "failed",
    copy,
    reset,
  };
}
