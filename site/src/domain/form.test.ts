import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createFetchLead } from "../adapters/fetch-lead";
import { FormStatus } from "../components/shell-form";
import { formIdle, formTransition } from "./form";

test("invalid submit stops before sending", () => {
  expect(formTransition(formIdle, { type: "submit", valid: false })).toEqual({
    status: "error",
    reason: "invalid",
  });
});

test("valid submit can succeed or fail", () => {
  const sending = formTransition(formIdle, { type: "submit", valid: true });
  expect(sending).toEqual({ status: "submitting" });
  expect(formTransition(sending, { type: "succeed" })).toEqual({ status: "done" });
  expect(formTransition(sending, { type: "fail", reason: "unavailable" })).toEqual({
    status: "error",
    reason: "unavailable",
  });
});

test("submit is ignored while sending or done", () => {
  const sending = { status: "submitting" } as const;
  expect(formTransition(sending, { type: "submit", valid: true })).toEqual(sending);
  const done = { status: "done" } as const;
  expect(formTransition(done, { type: "succeed" })).toEqual(done);
  expect(formTransition(done, { type: "reset" })).toEqual(formIdle);
});

test("success and failure do nothing until a submit", () => {
  expect(formTransition(formIdle, { type: "succeed" })).toEqual(formIdle);
  expect(formTransition({ status: "error", reason: "invalid" }, { type: "fail", reason: "unavailable" })).toEqual({
    status: "error",
    reason: "invalid",
  });
});

test("createFetchLead maps 400 to invalid and other failures to unavailable", async () => {
  const payload = { kind: "contact", email: "a@b.co", message: "hi" };
  const bad = createFetchLead((async () => new Response("{}", { status: 400 })) as unknown as typeof fetch);
  expect(await bad.submit("/api/lead", payload)).toEqual({ ok: false, reason: "invalid" });

  const results = await Promise.all(
    [429, 500, 503].map((status) => {
      const port = createFetchLead((async () => new Response("{}", { status })) as unknown as typeof fetch);
      return port.submit("/api/lead", payload);
    }),
  );
  for (const result of results) {
    expect(result).toEqual({ ok: false, reason: "unavailable" });
  }

  const down = createFetchLead((async () => { throw new Error("network"); }) as unknown as typeof fetch);
  expect(await down.submit("/api/lead", payload)).toEqual({ ok: false, reason: "unavailable" });
});

test("FormStatus distinguishes wired vs unwired unavailable errors", () => {
  const err = { status: "error", reason: "unavailable" } as const;
  const wired = renderToStaticMarkup(createElement(FormStatus, { state: err, wired: true }));
  expect(wired).toContain("Could not send your message right now. Please try again or reach out on ");
  expect(wired).not.toContain("Form delivery is not wired up during the beta");

  const unwired = renderToStaticMarkup(createElement(FormStatus, { state: err, wired: false }));
  expect(unwired).toContain("Form delivery is not wired up during the beta. Nothing was sent; open an issue on ");

  const invalid = renderToStaticMarkup(createElement(FormStatus, { state: { status: "error", reason: "invalid" }, wired: true }));
  expect(invalid).toContain("Check the fields and try again.");
});
