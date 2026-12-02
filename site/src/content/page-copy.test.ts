import { describe, expect, it } from "bun:test";
import { markdownFor } from "./machine";
import { allPageCopy, pageCopyFor } from "./page-copy";
import { routeByPath } from "./routes";

describe("page-copy registry", () => {
  it("covers 22 unique routes with valid route entries and no em dashes", () => {
    expect(allPageCopy.length).toBe(22);
    const seen = new Set<string>();
    for (const entry of allPageCopy) {
      expect(seen.has(entry.path), `duplicate path ${entry.path}`).toBe(false);
      seen.add(entry.path);
      expect(routeByPath(entry.path), `missing route for ${entry.path}`).toBeDefined();
      expect(pageCopyFor(entry.path)).toBe(entry);
      expect(entry.lead.length).toBeGreaterThan(20);
      expect(entry.lead).not.toContain("\u2014");
      expect(entry.sections.length).toBeGreaterThanOrEqual(2);
      for (const section of entry.sections) {
        expect(section.heading.length).toBeGreaterThan(3);
        expect(section.body.length).toBeGreaterThan(20);
        expect(section.heading).not.toContain("\u2014");
        expect(section.body).not.toContain("\u2014");
        for (const bullet of section.bullets ?? []) {
          expect(bullet).not.toContain("\u2014");
        }
      }
    }
  });

  it("renders rich markdown twins for populated indexable routes", () => {
    const apiMd = markdownFor("/features/api");
    expect(apiMd).toContain("## Scoped tokens, rate limits, and audit trail");
    expect(apiMd).toContain("403 when a read token hits a write route");

    const solutionsMd = markdownFor("/solutions");
    expect(solutionsMd).toContain("## Ready to deploy today");

    const ossMd = markdownFor("/open-source");
    expect(ossMd).toContain("## Verify the classifier locally");
  });
});
