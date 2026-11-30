import type { APIRoute } from "astro";
import { aiTrafficPath } from "../../content/ai-traffic";
import { aiTrafficMarkdown } from "../../content/ai-traffic-text";
import { markdownFor } from "../../content/machine";

export const GET: APIRoute = () =>
  new Response(`${markdownFor(aiTrafficPath).trim()}\n\n${aiTrafficMarkdown()}`, {
    headers: { "content-type": "text/markdown; charset=utf-8" },
  });
