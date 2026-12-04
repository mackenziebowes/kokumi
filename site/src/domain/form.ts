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
  switch (event.type) {
    case "reset":
      return formIdle;
    case "submit":
      if (state.status === "submitting" || state.status === "done") return state;
      return event.valid ? { status: "submitting" } : { status: "error", reason: "invalid" };
    case "succeed":
      return state.status === "submitting" ? { status: "done" } : state;
    case "fail":
      return state.status === "submitting" ? { status: "error", reason: event.reason } : state;
    default:
      throw new Error(`Unhandled form event: ${JSON.stringify(event)}`);
  }
}

export function validateFormFields(fields: FormField[], values: Record<string, string>): boolean {
  return fields.every((field) => {
    const value = (values[field.name] ?? "").trim();
    switch (field.type) {
      case "email":
        return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      case "number": {
        const n = Number(value);
        return value.length > 0 && Number.isFinite(n) && n >= 0;
      }
      case "text":
      case "textarea":
      case "select":
        return field.name === "message" ? value.length > 0 && value.length <= 4000 : value.length > 0;
      default:
        throw new Error(`Unhandled field type: ${JSON.stringify(field)}`);
    }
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
