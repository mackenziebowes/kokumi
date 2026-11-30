import { expect, test } from "bun:test";
import { classifyPageFile, realRoutePaths } from "./page-file";

test("a page file is a fixed route, a dynamic file, or something else", () => {
  expect(classifyPageFile("index.astro")).toEqual({ kind: "page", surface: "html", path: "/" });
  expect(classifyPageFile("docs/index.astro")).toEqual({ kind: "page", surface: "html", path: "/docs" });
  expect(classifyPageFile("features/ai-traffic.astro")).toEqual({ kind: "page", surface: "html", path: "/features/ai-traffic" });
  expect(classifyPageFile("docs/quickstart.md.ts")).toEqual({ kind: "page", surface: "markdown", path: "/docs/quickstart" });
  expect(classifyPageFile("404.astro")).toEqual({ kind: "page", surface: "html", path: "/404" });
  expect(classifyPageFile("[...path].astro")).toEqual({ kind: "dynamic", surface: "html" });
  expect(classifyPageFile("[...path].md.ts")).toEqual({ kind: "dynamic", surface: "markdown" });
  expect(classifyPageFile("go/[channel]/[slug].ts")).toEqual({ kind: "other" });
  expect(classifyPageFile("blog/rss.xml.ts")).toEqual({ kind: "other" });
  expect(classifyPageFile("robots.txt.ts")).toEqual({ kind: "other" });
});

test("the catch-all skips routes that already have a page file", () => {
  const files = ["index.astro", "product.astro", "product.md.ts", "pricing.astro", "[...path].astro", "[...path].md.ts"];
  const routes = [{ path: "/" }, { path: "/product" }, { path: "/pricing" }, { path: "/blog" }];
  const open = (surface: "html" | "markdown") => {
    const real = realRoutePaths(files, surface);
    return routes.filter((route) => !real.has(route.path)).map((route) => route.path);
  };
  expect(open("html")).toEqual(["/blog"]);
  expect(open("markdown")).toEqual(["/", "/pricing", "/blog"]);
});
