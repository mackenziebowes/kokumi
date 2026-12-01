import { cueAttrs, type CueSlot, type PageHypothesis } from "../domain/page-hypothesis";

export const docsSelfHostingHypothesis: PageHypothesis = {
  who: {
    visitor: "Developer or solo founder wanting free, cookie-free analytics on their own Cloudflare account.",
    feeling: "Worried setup requires secret Cloudflare dashboard clicks or a surprise bill on a traffic spike.",
    blames: "Heavy Docker stacks that cost monthly VPS fees or serverless tools with hidden overage charges.",
    assumed: true,
  },
  goal: {
    feeling: "Confident deploying Worker + D1 in minutes with zero ongoing cost.",
    circumstance: "Running `wrangler d1 create`, applying `schema.sql`, and seeing `kokumi health` exit 0.",
  },
  cue: "proof",
  metric: {
    event: "deploy_click",
    provesWrong: "Visitors abandon before applying migrations or configuring `READ_TOKEN` and `VISITOR_SALT`.",
  },
};

export function docsSelfHostingCue(slot: CueSlot): Record<string, string> {
  return cueAttrs("docs-self-hosting", docsSelfHostingHypothesis.cue, slot);
}
