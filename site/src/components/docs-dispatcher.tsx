import { useEffect, useReducer, useRef, useState } from "react";
import {
  compileDispatchEnvelope,
  dispatchHaves,
  dispatchPresets,
  estimateTokens,
  initialDispatch,
  reduceDispatch,
  type DispatchHave,
  type DispatchPreset,
} from "../domain/docs-dispatch";
import { writeClipboard } from "../lib/use-copy";

const presetLabel: Record<DispatchPreset, string> = {
  "cf-worker": "Cloudflare Worker + D1",
  "external-cms": "External CMS (visit.js)",
  "rust-cli": "Rust CLI",
  "privacy-audit": "Privacy audit",
};

const haveLabel: Record<DispatchHave, string> = {
  "wrangler-auth": "wrangler logged in",
  "d1-ready": "D1 database ready",
  "tokens-set": "Tokens set",
};

const chip = "border px-3 py-2 text-left text-sm";
const on = "border-[var(--sumi)] bg-[var(--sumi)] text-[var(--washi)]";
const off = "border-border bg-[var(--washi-card)] text-[var(--sumi)] hover:border-[var(--sumi-muted)]";

export function DocsDispatcher() {
  const [state, send] = useReducer(reduceDispatch, undefined, initialDispatch);
  const [origin, setOrigin] = useState("https://kokumi.dev");
  const timer = useRef<number | null>(null);
  useEffect(() => {
    setOrigin(window.location.origin);
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
    };
  }, []);
  const envelope = compileDispatchEnvelope(state, origin);
  const tokens = estimateTokens(envelope);

  async function onCopy() {
    if (timer.current !== null) {
      window.clearTimeout(timer.current);
      timer.current = null;
    }
    const ok = await writeClipboard(envelope);
    if (ok) {
      send({ type: "copy_ok" });
      timer.current = window.setTimeout(() => {
        send({ type: "copy_reset" });
        timer.current = null;
      }, 1800);
    } else {
      send({ type: "copy_failed" });
    }
  }

  const label =
    state.copy === "copied" ? "Copied" : state.copy === "failed" ? "Clipboard blocked. Allow clipboard access and retry." : "Copy Dispatch Envelope";

  return (
    <section aria-labelledby="dispatch-h" className="grid gap-4 border border-border p-5">
      <h2 id="dispatch-h" className="font-heading text-xl font-semibold tracking-tight text-[var(--sumi)]">
        Brief an agent
      </h2>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm text-muted-foreground">Where does Kokumi run?</legend>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {dispatchPresets.map((p) => (
            <button key={p} type="button" aria-pressed={state.preset === p} onClick={() => send({ type: "pick_preset", preset: p })} className={`${chip} ${state.preset === p ? on : off}`}>
              {presetLabel[p]}
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm text-muted-foreground">What do you already have?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {dispatchHaves.map((h) => {
            const active = state.have.includes(h);
            return (
              <button key={h} type="button" aria-pressed={active} onClick={() => send({ type: "toggle_have", have: h })} className={`${chip} ${active ? on : off}`}>
                {haveLabel[h]}
              </button>
            );
          })}
        </div>
      </fieldset>
      <button
        type="button"
        onClick={onCopy}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border border-[var(--basalt-hair)] bg-[var(--basalt)] px-4 py-3 font-mono text-xs text-[var(--basalt-ink)] hover:bg-[var(--basalt-elevated)]"
      >
        <span className="text-left">{label}</span>
        <span className="telemetry-num">{tokens} tok</span>
      </button>
    </section>
  );
}
