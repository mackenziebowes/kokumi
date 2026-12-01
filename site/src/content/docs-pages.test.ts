import { expect, test } from "bun:test";
import { docMarkdown, type DocSpec } from "../domain/doc-page";
import { dashboardFeatureSpec } from "./dashboard-feature";
import { docsApiSpec } from "./docs-api";
import { docsCliSpec } from "./docs-cli";
import { docsPrivacySpec } from "./docs-privacy";
import { docsSelfHostingSpec } from "./docs-self-hosting";
import { edgeAnalyticsSpec } from "./edge-analytics";
import { privacyRows } from "./privacy-rows";
import { routeByPath } from "./routes";

const specs: DocSpec[] = [
  docsCliSpec,
  docsSelfHostingSpec,
  docsApiSpec,
  docsPrivacySpec,
  edgeAnalyticsSpec,
  dashboardFeatureSpec,
];

test("doc specs render non-empty markdown with valid related links and no em dashes", () => {
  for (const spec of specs) {
    const md = docMarkdown(spec);
    expect(md.length).toBeGreaterThan(200);
    expect(md.includes("\u2014")).toBe(false);
    for (const rel of spec.related) {
      expect(routeByPath(rel.href)).toBeDefined();
    }
  }
});

test("cli and api docs stay grounded in shipped commands, exit codes, and privacy rows", () => {
  const cliMd = docMarkdown(docsCliSpec);
  for (const cmd of ["describe", "health", "moved", "post", "agents", "privacy", "init", "handover", "READ_TOKEN"]) {
    expect(cliMd).toContain(cmd);
  }
  expect(cliMd).toContain("Scope: MUTATE");
  expect(cliMd).toContain("Expect: exit 0");
  const apiMd = docMarkdown(docsApiSpec);
  for (const route of ["/api/v1/counts", "/api/v1/health", "/api/v1/privacy", "/api/v1/goals", "/api/v1/import"]) {
    expect(apiMd).toContain(route);
  }
  expect(apiMd).toContain("Scope: READ");
  expect(apiMd).toContain("Expect: HTTP 200");
  const privMd = docMarkdown(docsPrivacySpec);
  for (const row of privacyRows) {
    expect(privMd).toContain(row.name);
  }
});
