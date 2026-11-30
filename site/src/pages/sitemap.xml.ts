import type { APIRoute } from "astro";
import { sitemapXml } from "../content/machine";

export const GET: APIRoute = ({ site }) => {
  const origin = (site ?? new URL("http://localhost:4321")).toString().replace(/\/$/, "");
  return new Response(sitemapXml(origin), { headers: { "content-type": "application/xml; charset=utf-8" } });
};
