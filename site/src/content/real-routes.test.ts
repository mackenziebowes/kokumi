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
  expect(files).toContain("features/privacy.astro");
  expect(files).toContain("features/privacy.md.ts");
  expect(files).toContain("docs/quickstart.astro");
  expect(files).toContain("docs/quickstart.md.ts");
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
  for (const path of ["/", "/product", "/features/ai-traffic", "/features/privacy", "/docs/quickstart", "/pricing", "/vs", "/vs/umami", "/vs/plausible", "/vs/google-analytics"]) {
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
