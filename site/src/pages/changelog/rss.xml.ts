import type { APIRoute } from "astro";
import { rssXml } from "../../content/machine";

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL("http://localhost:4321")).toString().replace(/\/$/, "");
  return new Response(rssXml("Kokumi changelog", "/changelog", origin), {
    headers: { "content-type": "application/rss+xml; charset=utf-8" },
  });
};
