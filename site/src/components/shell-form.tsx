import { useReducer } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formIdle, formTransition } from "../domain/form";
import type { FormField, FormSpec } from "../content/forms";
import { eventAttrs } from "../ports/events";

function filled(field: FormField, data: FormData): boolean {
  const value = String(data.get(field.name) ?? "").trim();
  if (field.type === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  if (field.type === "number") return value.length > 0 && Number(value) >= 0;
  return value.length > 0;
}

export function ShellForm({ spec }: { spec: FormSpec }) {
  const [state, dispatch] = useReducer(formTransition, formIdle);
  const message =
    state.status === "error" && state.reason === "invalid"
      ? "Check the fields and try again."
      : state.status === "error"
        ? "This form is not connected to a sender yet."
        : state.status === "submitting"
          ? "Sending."
          : null;

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const valid = spec.fields.every((field) => filled(field, data));
    dispatch({ type: "submit", valid });
    if (valid) queueMicrotask(() => dispatch({ type: "fail", reason: "unavailable" }));
  }

  return (
    <form className="mt-6 grid max-w-md gap-3" onSubmit={onSubmit} {...eventAttrs({ name: spec.event, feature: spec.feature })}>
      {spec.note ? <p className="text-sm text-muted-foreground">{spec.note}</p> : null}
      {spec.fields.map((field) => {
        const id = `${spec.event}-${field.name}`;
        return (
          <div key={field.name} className="grid gap-1.5">
            <Label htmlFor={id}>{field.label}</Label>
            {field.type === "textarea" ? (
              <textarea id={id} name={field.name} required rows={4} className="rounded-lg border border-input bg-background px-3 py-2 text-sm" />
            ) : field.type === "select" ? (
              <select id={id} name={field.name} required className="h-9 rounded-lg border border-input bg-background px-3 text-sm">
                <option value="">Choose</option>
                {field.options.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            ) : (
              <Input id={id} name={field.name} type={field.type} required />
            )}
          </div>
        );
      })}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={state.status === "submitting"}>{spec.submit}</Button>
        {state.status === "error" ? (
          <Button type="button" variant="ghost" onClick={() => dispatch({ type: "reset" })}>Edit</Button>
        ) : null}
      </div>
      {message ? <p role="status">{message}</p> : null}
    </form>
  );
}
