import type { APIRoute } from "astro";
import { estimateTokens } from "../domain/doc-loadout";
import { GET as llms } from "../pages/llms.txt.ts";
import { GET as hub } from "../pages/docs.md.ts";
import { GET as quickstart } from "../pages/docs/quickstart.md.ts";
import { GET as selfHosting } from "../pages/docs/self-hosting.md.ts";
import { GET as api } from "../pages/docs/api.md.ts";
import { GET as cli } from "../pages/docs/cli.md.ts";
import { GET as privacy } from "../pages/docs/data-and-privacy.md.ts";
import type { MachineTwinPath } from "./docs-facts";

const handlers: Record<MachineTwinPath, APIRoute> = {
  "/llms.txt": llms,
  "/docs.md": hub,
  "/docs/quickstart.md": quickstart,
  "/docs/self-hosting.md": selfHosting,
  "/docs/api.md": api,
  "/docs/cli.md": cli,
  "/docs/data-and-privacy.md": privacy,
};

// Built once at build time by rendering each twin's own route handler.
export async function machineTokenSizes(): Promise<Record<string, number>> {
  const out: Record<string, number> = {};
  for (const [path, get] of Object.entries(handlers)) {
    const res = await get({ url: new URL(`https://kokumi.dev${path}`), site: new URL("https://kokumi.dev") } as never);
    out[path] = estimateTokens(await res.text());
  }
  return out;
}
