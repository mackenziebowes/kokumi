import { useEffect, useReducer } from "react"

import { COPY_RESET_MS, copyReducer } from "@/lib/proof-export.ts"

const LABEL = { idle: "Copy", copied: "Copied", failed: "Copy failed" } as const

// Copies text built at click time. idle -> copied | failed -> idle after 1800 ms.
export function CopyProofButton({ format, text, what }: { format?: "Markdown" | "JSON"; text: () => string; what: string }) {
  const [state, dispatch] = useReducer(copyReducer, "idle")

  useEffect(() => {
    if (state === "idle") return
    const timer = window.setTimeout(() => dispatch("reset"), COPY_RESET_MS)
    return () => window.clearTimeout(timer)
  }, [state])

  function copy() {
    let value: string
    try {
      value = text()
    } catch {
      dispatch("failed")
      return
    }
    if (!navigator.clipboard?.writeText) {
      dispatch("failed")
      return
    }
    navigator.clipboard.writeText(value).then(
      () => dispatch("copied"),
      () => dispatch("failed"),
    )
  }

  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`Copy ${what}${format ? ` as ${format}` : ""}`}
      data-state={state}
      className="inline-grid grid-flow-col items-center gap-1.5 border border-[var(--surface-hair)] px-2.5 py-1 font-mono text-xs text-[var(--surface-fg)] hover:bg-[var(--surface-raised)] data-[state=copied]:border-[var(--band-verified)] data-[state=failed]:border-[var(--vermilion)]"
    >
      {LABEL[state]}{state === "idle" && format ? ` ${format}` : ""}
      <span aria-live="polite" className="sr-only">
        {state === "copied" ? `${what} copied` : state === "failed" ? `Could not copy ${what}. The browser blocked the clipboard.` : ""}
      </span>
    </button>
  )
}
