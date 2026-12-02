import { useReducer, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fetchLead } from "../adapters/fetch-lead";
import { formIdle, formTransition, submitLeadViaPort, type FormState } from "../domain/form";
import type { FormSpec } from "../content/forms";
import { site } from "../content/site";
import { eventAttrs } from "../ports/events";
import type { LeadSubmitPort } from "../ports/lead-submit";

export function FormStatus({ state, wired }: { state: FormState; wired: boolean }) {
  if (state.status === "submitting") {
    return <p role="status" className="text-sm text-muted-foreground">Sending.</p>;
  }
  if (state.status !== "error") return null;
  if (state.reason === "invalid") {
    return <p role="status" className="text-sm text-destructive">Check the fields and try again.</p>;
  }
  const message = wired
    ? "Could not send your message right now. Please try again or reach out on "
    : "Form delivery is not wired up during the beta. Nothing was sent; open an issue on ";
  return (
    <p role="status" className="border border-border bg-[var(--washi-card)] p-3 text-sm text-foreground">
      {message}
      <a href={site.githubUrl} className="underline underline-offset-4">GitHub</a>.
    </p>
  );
}

export function ShellForm({ spec, leadPort = fetchLead }: { spec: FormSpec; leadPort?: LeadSubmitPort }) {
  const [state, dispatch] = useReducer(formTransition, formIdle);
  const [sentEmail, setSentEmail] = useState("");

  function handleReset() {
    setSentEmail("");
    dispatch({ type: "reset" });
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const values: Record<string, string> = {};
    for (const field of spec.fields) {
      values[field.name] = String(data.get(field.name) ?? "");
    }
    const page = typeof window !== "undefined" ? window.location.pathname : undefined;
    const next = await submitLeadViaPort({ spec, values, page, port: leadPort, dispatch });
    if (next.status === "done") {
      setSentEmail((values.email ?? "").trim());
      form.reset();
    }
  }

  if (state.status === "done") {
    return (
      <div className="mt-6 grid max-w-md gap-3 border border-border bg-[var(--washi-card)] p-4">
        <p role="status" className="text-sm text-foreground">
          {sentEmail ? `Message sent. We will reply to ${sentEmail}.` : "Message sent."}
        </p>
        <div className="grid justify-start">
          <Button type="button" variant="outline" onClick={handleReset}>Send another</Button>
        </div>
      </div>
    );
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
              <textarea id={id} name={field.name} required rows={4} className="border border-input bg-background px-3 py-2 text-sm" />
            ) : field.type === "select" ? (
              <select id={id} name={field.name} required className="h-9 border border-input bg-background px-3 text-sm">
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
      <div className="grid grid-flow-col items-center justify-start gap-3">
        <Button type="submit" disabled={state.status === "submitting"}>{spec.submit}</Button>
        {state.status === "error" ? (
          <Button type="button" variant="ghost" onClick={handleReset}>Edit</Button>
        ) : null}
      </div>
      <FormStatus state={state} wired={Boolean(spec.endpoint)} />
    </form>
  );
}
