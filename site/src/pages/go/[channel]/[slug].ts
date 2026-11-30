import type { APIRoute } from "astro";
import { goLinks, resolveGo } from "../../../content/go";

export function getStaticPaths() {
  return goLinks.map((link) => ({ params: { channel: link.channel, slug: link.slug } }));
}

export const GET: APIRoute = ({ params }) => {
  const link = resolveGo(params.channel ?? "", params.slug ?? "");
  if (!link) return new Response("No short link is registered.", { status: 404 });
  return Response.redirect(link.target, 302);
};
