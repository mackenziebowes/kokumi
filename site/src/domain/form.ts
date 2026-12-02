import type { FormField, FormSpec } from "../content/forms";
import type { LeadPayload, LeadSubmitPort } from "../ports/lead-submit";

export type FormState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "done" }
  | { status: "error"; reason: "invalid" | "unavailable" };

export type FormEvent =
  | { type: "submit"; valid: boolean }
  | { type: "succeed" }
  | { type: "fail"; reason: "invalid" | "unavailable" }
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

export function validateFormFields(fields: FormField[], values: Record<string, string>): boolean {
  return fields.every((field) => {
    const value = (values[field.name] ?? "").trim();
    if (field.type === "email") {
      return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    }
    if (field.type === "number") {
      const n = Number(value);
      return value.length > 0 && Number.isFinite(n) && n >= 0;
    }
    if (field.name === "message") {
      return value.length > 0 && value.length <= 4000;
    }
    return value.length > 0;
  });
}

export async function submitLeadViaPort(options: {
  spec: FormSpec;
  values: Record<string, string>;
  page?: string;
  port: LeadSubmitPort;
  dispatch: (event: FormEvent) => void;
}): Promise<FormState> {
  const { spec, values, page, port, dispatch } = options;
  const valid = validateFormFields(spec.fields, values);
  dispatch({ type: "submit", valid });
  if (!valid) return { status: "error", reason: "invalid" };

  if (!spec.endpoint || !spec.kind) {
    await Promise.resolve();
    dispatch({ type: "fail", reason: "unavailable" });
    return { status: "error", reason: "unavailable" };
  }

  const payload: LeadPayload = {
    kind: spec.kind,
    email: (values.email ?? "").trim(),
    message: (values.message ?? "").trim(),
    ...(page ? { page } : {}),
  };
  const result = await port.submit(spec.endpoint, payload);
  if (result.ok) {
    dispatch({ type: "succeed" });
    return { status: "done" };
  }
  dispatch({ type: "fail", reason: result.reason });
  return { status: "error", reason: result.reason };
}
