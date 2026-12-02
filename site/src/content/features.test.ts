import { expect, test } from "bun:test";
import { featureStatuses } from "../domain/status";
import { featureByKey, features } from "./features";

test("feature keys are unique and statuses are known", () => {
  const keys = features.map((item) => item.key);
  expect(new Set(keys).size).toBe(keys.length);
  for (const item of features) expect(featureStatuses).toContain(item.status);
});

test("post scorecard records a page label, not a crawl", () => {
  const feature = featureByKey("post-scorecard");
  expect(feature.status).toBe("live");
  expect(feature.prUrl).toBeUndefined();
  expect(feature.statusNote).toContain("optional label (post, product, or offer)");
  expect(feature.statusNote).toContain("A page that sends nothing stays a page.");
  expect(feature.statusNote.toLowerCase().includes("pagebook")).toBe(false);
});

test("mcp is cut and cli feature points to /features/cli", () => {
  expect(features.some((f) => f.key === "mcp")).toBe(false);
  expect(featureByKey("cli").path).toBe("/features/cli");
  expect(featureByKey("campaign-links").status).toBe("live");
});
