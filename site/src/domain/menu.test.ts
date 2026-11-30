import { expect, test } from "bun:test";
import { menuClosed, menuTransition } from "./menu";

test("open and close", () => {
  const open = menuTransition(menuClosed, { type: "open" });
  expect(open).toEqual({ status: "open" });
  expect(menuTransition(open, { type: "close" })).toEqual(menuClosed);
  expect(menuTransition(menuClosed, { type: "close" })).toEqual(menuClosed);
});

test("section expands and collapses", () => {
  const open = menuTransition(menuClosed, { type: "open" });
  const product = menuTransition(open, { type: "toggle", id: "product" });
  expect(product).toEqual({ status: "section", id: "product" });
  expect(menuTransition(product, { type: "toggle", id: "product" })).toEqual({ status: "open" });
  expect(menuTransition(product, { type: "toggle", id: "compare" })).toEqual({ status: "section", id: "compare" });
});

test("a closed menu ignores section toggles", () => {
  expect(menuTransition(menuClosed, { type: "toggle", id: "product" })).toEqual(menuClosed);
});

test("opening does not collapse an expanded section", () => {
  const section = { status: "section", id: "product" } as const;
  expect(menuTransition(section, { type: "open" })).toEqual(section);
  expect(menuTransition(section, { type: "close" })).toEqual(menuClosed);
});
