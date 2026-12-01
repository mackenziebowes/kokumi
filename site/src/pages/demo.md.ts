import type { APIRoute } from "astro";
import { demoMarkdown, demoPath } from "../content/demo";
import { markdownFor } from "../content/machine";
import { loadDemoSnapshot } from "../domain/demo-fixture";

export const GET: APIRoute = () => {
  const snapshot = loadDemoSnapshot();
  return new Response(`${markdownFor(demoPath).trim()}\n\n${demoMarkdown(snapshot)}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
};
