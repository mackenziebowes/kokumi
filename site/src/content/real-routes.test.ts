import { expect, test } from "bun:test";
import { classifyPageFile } from "../domain/page-file";
import { indexableRoutes, routes } from "./routes";
import { pageFiles, realRoutes } from "./real-routes";

test("page files on disk are the real routes the catch-alls skip", () => {
  const files = pageFiles();
  expect(files).toContain("index.astro");
  expect(files).toContain("product.astro");
  expect(files).toContain("product.md.ts");
  expect(files).toContain("features/ai-traffic.astro");
  expect(files).toContain("features/ai-traffic.md.ts");
  expect(files).toContain("features/edge-analytics.astro");
  expect(files).toContain("features/edge-analytics.md.ts");
  expect(files).toContain("features/dashboard.astro");
  expect(files).toContain("features/dashboard.md.ts");
  expect(files).toContain("features/privacy.astro");
  expect(files).toContain("features/privacy.md.ts");
  expect(files).toContain("features/post-scorecard.astro");
  expect(files).toContain("features/post-scorecard.md.ts");
  expect(files).toContain("features/campaign-links.astro");
  expect(files).toContain("features/campaign-links.md.ts");
  expect(files).toContain("features/goals.astro");
  expect(files).toContain("features/goals.md.ts");
  expect(files).toContain("features/data-health.astro");
  expect(files).toContain("features/data-health.md.ts");
  expect(files).toContain("features/cli.astro");
  expect(files).toContain("features/cli.md.ts");
  expect(files).toContain("features/import.astro");
  expect(files).toContain("features/import.md.ts");
  expect(files).toContain("features/journeys.astro");
  expect(files).toContain("features/journeys.md.ts");
  expect(files).toContain("solutions/developers.astro");
  expect(files).toContain("solutions/developers.md.ts");
  expect(files).toContain("demo.astro");
  expect(files).toContain("demo.md.ts");
  expect(files).toContain("docs/quickstart.astro");
  expect(files).toContain("docs/quickstart.md.ts");
  expect(files).toContain("docs/cli.astro");
  expect(files).toContain("docs/cli.md.ts");
  expect(files).toContain("docs/self-hosting.astro");
  expect(files).toContain("docs/self-hosting.md.ts");
  expect(files).toContain("docs/api.astro");
  expect(files).toContain("docs/api.md.ts");
  expect(files).toContain("docs/data-and-privacy.astro");
  expect(files).toContain("docs/data-and-privacy.md.ts");
  expect(files).toContain("pricing.astro");
  expect(files).toContain("pricing.md.ts");
  expect(files).toContain("vs/index.astro");
  expect(files).toContain("vs.md.ts");
  expect(files).toContain("vs/umami.astro");
  expect(files).toContain("vs/umami.md.ts");
  expect(files).toContain("vs/plausible.astro");
  expect(files).toContain("vs/plausible.md.ts");
  expect(files).toContain("vs/google-analytics.astro");
  expect(files).toContain("vs/google-analytics.md.ts");
  expect(files).toContain("[...path].astro");
  expect(files).toContain("[...path].md.ts");

  const html = realRoutes("html");
  const markdown = realRoutes("markdown");
  for (const path of [
    "/", "/product", "/demo", "/features/ai-traffic", "/features/edge-analytics",
    "/features/dashboard", "/features/privacy", "/features/post-scorecard", "/features/campaign-links", "/features/goals", "/features/data-health", "/features/cli", "/features/import", "/features/journeys", "/solutions/developers", "/docs/quickstart", "/docs/cli",
    "/docs/self-hosting", "/docs/api", "/docs/data-and-privacy",
    "/pricing", "/vs", "/vs/umami", "/vs/plausible", "/vs/google-analytics",
  ]) {
    expect(html.has(path)).toBe(true);
    expect(markdown.has(path)).toBe(path !== "/");
  }
  expect(markdown.has("/")).toBe(false);

  for (const file of files) {
    const found = classifyPageFile(file);
    if (found.kind !== "page" || found.path === "/404") continue;
    const source = found.surface === "html" ? routes : indexableRoutes();
    expect(source.some((route) => route.path === found.path)).toBe(true);
    const real = found.surface === "html" ? html : markdown;
    expect(real.has(found.path)).toBe(true);
  }
});
