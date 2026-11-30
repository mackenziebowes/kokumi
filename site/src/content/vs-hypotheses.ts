import type { PageHypothesis } from "../domain/page-hypothesis";

const proof = "proof" as const;

export const vsHypothesis: PageHypothesis = {
  who: {
    visitor: "Someone comparing analytics tools, often after searching for an Umami alternative.",
    feeling: "Unsure which tool answers the question they actually have.",
    blames: "Comparison pages that hide what the newer tool does not do.",
    assumed: true,
  },
  goal: {
    feeling: "Able to pick one comparison and see an honest difference.",
    circumstance: "One matrix, with every Kokumi cell taken from the feature registry.",
  },
  cue: proof,
  metric: {
    event: "demo_open",
    provesWrong: "The matrix is seen and demo_open does not follow. The side-by-side did not make the difference concrete enough to open the demo.",
  },
};

export const umamiHypothesis: PageHypothesis = {
  who: {
    visitor: "A developer who self-hosts Umami and wants crawlers counted, not dropped.",
    feeling: "In control of the server, and blind to AI crawlers the script never sees.",
    blames: "Umami drops bot hits, and the check is the user agent.",
    assumed: true,
  },
  goal: {
    feeling: "In control on their own Cloudflare account.",
    circumstance: "A table that shows what Umami already ships, and the Kokumi status of the crawler record.",
  },
  cue: proof,
  metric: {
    event: "demo_open",
    provesWrong: "The Umami table is seen and demo_open does not follow. The edge and AI rows did not earn a look at the demo.",
  },
};

export const plausibleHypothesis: PageHypothesis = {
  who: {
    visitor: "Someone on Plausible who wants a simple dashboard and a view of AI crawlers.",
    feeling: "Settled on a hosted product, and uneasy about requests the script never sees.",
    blames: "Plausible filters crawlers out and only shows people who click through from AI tools.",
    assumed: true,
  },
  goal: {
    feeling: "Informed about crawler reads without pretending the dashboard already exists.",
    circumstance: "A table where Plausible keeps the hosted dashboard and Kokumi's crawler row shows its real status.",
  },
  cue: proof,
  metric: {
    event: "demo_open",
    provesWrong: "The Plausible table is seen and demo_open does not follow. Naming the crawler gap did not get them to open the demo.",
  },
};

export const gaHypothesis: PageHypothesis = {
  who: {
    visitor: "A writer or indie builder who finds Google Analytics built for analysts.",
    feeling: "Lost, and a bit resentful toward analytics.",
    blames: "A setup that feels made for a team with an analyst, and numbers that do not say which post worked.",
    assumed: true,
  },
  goal: {
    feeling: "Calm enough to choose, including choosing to stay.",
    circumstance: "A list of the Google tools they would give up, next to Kokumi statuses that are not all Live.",
  },
  cue: proof,
  metric: {
    event: "deploy_click",
    provesWrong: "The give-up list and the table are seen and deploy_click does not follow. The contrast did not make deploying the next step.",
  },
};

export const vsCue = { prefix: "vs", slot: vsHypothesis.cue };
export const umamiCue = { prefix: "vs-umami", slot: umamiHypothesis.cue };
export const plausibleCue = { prefix: "vs-plausible", slot: plausibleHypothesis.cue };
export const gaCue = { prefix: "vs-google-analytics", slot: gaHypothesis.cue };
