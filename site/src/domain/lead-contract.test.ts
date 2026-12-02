import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createFetchLead } from "../adapters/fetch-lead";
import { ShellForm } from "../components/shell-form";
import { formFor, newsletterForm, notifyForm } from "../content/forms";
import type { LeadPayload, LeadSubmitPort } from "../ports/lead-submit";
import { formIdle, formTransition, submitLeadViaPort, type FormEvent } from "./form";

const root = join(import.meta.dir, "../../..");

function recorder() {
  let s = formIdle;
  const events: FormEvent[] = [];
  const dispatch = (e: FormEvent) => { events.push(e); s = formTransition(s, e); };
  return { events, dispatch };
}

test("only /contact form specifies /api/lead and kind contact", () => {
  const contact = formFor("/contact");
  expect(contact?.endpoint).toBe("/api/lead");
  expect(contact?.kind).toBe("contact");
  expect(formFor("/waitlist")?.endpoint).toBeUndefined();
  expect(newsletterForm.endpoint).toBeUndefined();
  expect(notifyForm("hosted").endpoint).toBeUndefined();
});

test("ShellForm orchestration handles 201, 503/429, rejected fetch, and unwired forms", async () => {
  const contact = formFor("/contact")!;
  const calls: { endpoint: string; payload: LeadPayload }[] = [];
  const stub: LeadSubmitPort = {
    async submit(endpoint, payload) { calls.push({ endpoint, payload }); return { ok: true, id: "lead_123" }; },
  };
  const values = { email: " ada@example.com ", message: " Hello Kokumi " };

  const ok = recorder();
  expect(await submitLeadViaPort({ spec: contact, values, page: "/contact", port: stub, dispatch: ok.dispatch })).toEqual({ status: "done" });
  expect(ok.events).toEqual([{ type: "submit", valid: true }, { type: "succeed" }]);
  expect(calls).toEqual([{ endpoint: "/api/lead", payload: { kind: "contact", email: "ada@example.com", message: "Hello Kokumi", page: "/contact" } }]);

  const bad = recorder();
  expect(await submitLeadViaPort({ spec: contact, values: { email: "bad", message: "hi" }, port: stub, dispatch: bad.dispatch })).toEqual({
    status: "error", reason: "invalid",
  });
  expect(calls.length).toBe(1);

  for (const status of [503, 429]) {
    const port = createFetchLead((async () => new Response("{}", { status })) as unknown as typeof fetch);
    const run = recorder();
    expect(await submitLeadViaPort({ spec: contact, values, port, dispatch: run.dispatch })).toEqual({ status: "error", reason: "unavailable" });
    expect(run.events).toEqual([{ type: "submit", valid: true }, { type: "fail", reason: "unavailable" }]);
  }

  const net = createFetchLead((async () => { throw new Error("down"); }) as unknown as typeof fetch);
  expect(await submitLeadViaPort({ spec: contact, values, port: net, dispatch: recorder().dispatch })).toEqual({ status: "error", reason: "unavailable" });

  const okFetch = createFetchLead((async () => new Response(JSON.stringify({ ok: true, id: "abc" }), { status: 201 })) as unknown as typeof fetch);
  expect(await okFetch.submit("/api/lead", { kind: "contact", email: "a@b.co", message: "hi" })).toEqual({ ok: true, id: "abc" });

  expect(await submitLeadViaPort({ spec: newsletterForm, values: { email: "a@b.co" }, port: stub, dispatch: recorder().dispatch })).toEqual({
    status: "error", reason: "unavailable",
  });
  expect(calls.length).toBe(1);
});

test("ShellForm SSR renders /contact fields cleanly", () => {
  const html = renderToStaticMarkup(createElement(ShellForm, { spec: formFor("/contact")! }));
  for (const tok of ['data-kokumi-event="contact_submit"', 'name="email"', 'type="email"', 'name="message"', "<textarea", ">Send</button>"]) {
    expect(html).toContain(tok);
  }
});

const read = (p: string) => readFileSync(join(root, p), "utf8");

test("cross-layer parity between site form, worker lead handler, and D1 schema", () => {
  const libRs = read("src/lib.rs");
  const leadRs = read("src/lead.rs") + read("src/lead/parse.rs");
  const schema = read("schema.sql");
  const mig = read("migrations/2026-12-02-leads.sql");

  expect(libRs).toContain("mod lead;");
  expect(libRs).toContain('path == "/api/lead"');
  expect(libRs).toContain("lead::submit(req, &env)");
  for (const tok of ['"contact"', '"email"', '"message"', '"page"', "INSERT INTO leads", "note_write_failure", "cors_headers"]) {
    expect(leadRs).toContain(tok);
  }
  const norm = (s: string) => s.replace(/\s+/g, " ").trim();
  const ddl = "CREATE TABLE IF NOT EXISTS leads ( id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('contact')), email TEXT NOT NULL, payload_json TEXT NOT NULL, created_at INTEGER NOT NULL );";
  const idx = "CREATE INDEX IF NOT EXISTS leads_created_at ON leads (created_at DESC);";
  for (const sql of [norm(schema), norm(mig)]) { expect(sql).toContain(ddl); expect(sql).toContain(idx); }
});
