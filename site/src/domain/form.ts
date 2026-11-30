export type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "done" }
  | { status: "error"; reason: "invalid" | "unavailable" };

export type FormEvent =
  | { type: "submit"; valid: boolean }
  | { type: "succeed" }
  | { type: "fail"; reason: "unavailable" }
  | { type: "reset" };

export const formIdle: FormState = { status: "idle" };

export function formTransition(state: FormState, event: FormEvent): FormState {
  if (event.type === "reset") return formIdle;
  if (event.type === "submit") {
    if (state.status === "submitting" || state.status === "done") return state;
    return event.valid ? { status: "submitting" } : { status: "error", reason: "invalid" };
  }
  if (state.status !== "submitting") return state;
  if (event.type === "succeed") return { status: "done" };
  return { status: "error", reason: event.reason };
}
