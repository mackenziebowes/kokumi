import { expect, test } from "bun:test";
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
