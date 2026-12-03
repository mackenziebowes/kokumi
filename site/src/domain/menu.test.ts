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
  const features = menuTransition(open, { type: "toggle", id: "features" });
  expect(features).toEqual({ status: "section", id: "features" });
  expect(menuTransition(features, { type: "toggle", id: "features" })).toEqual({ status: "open" });
  expect(menuTransition(features, { type: "toggle", id: "resources" })).toEqual({ status: "section", id: "resources" });
});

test("a closed menu ignores section toggles", () => {
  expect(menuTransition(menuClosed, { type: "toggle", id: "features" })).toEqual(menuClosed);
});

test("opening does not collapse an expanded section", () => {
  const section = { status: "section", id: "features" } as const;
  expect(menuTransition(section, { type: "open" })).toEqual(section);
  expect(menuTransition(section, { type: "close" })).toEqual(menuClosed);
});
