import { feature, type Feature } from "../domain/feature";
import { plugFeatures } from "./features-plug";

const repo = "https://github.com/mackenziebowes/kokumi";

const postNote =
  "The page script sends an optional label (post, product, or offer), title, and publish time. Kokumi stores that as its own record and joins day 1, 7, and 30 onto existing path counts. A page that sends nothing stays a page.";

export const features: Feature[] = [
  feature("edge-analytics", "People vs agents at the edge", "Every page, .md twin and llms.txt request counted at Cloudflare's edge, split into people, verified agents, claimed agents, unconfirmed browsers.", "live", "Slice 1 counts. classify.rs.", "see", "launch", "/features/edge-analytics"),
  feature("ai-traffic", "AI traffic", "Which AI agents read you, verified against operators' published IP lists, and which AI tools sent people over.", "live", "GET /api/v1/citations, kokumi citations, and the Dashboard Per-Page Read vs. Cited ledger ship with verified vs. claimed quarantine and .md twin rollup.", "see", "launch", "/features/ai-traffic"),
  feature("dashboard", "Dashboard", "One screen per site: people today vs usual, top pages, sources, agents.", "live", "Self-hosted Cloudflare Worker in dashboard/: counts, posts, health, privacy, proof export, and CLI parity.", "see", "launch", "/features/dashboard", `${repo}/pull/1`),
  feature("reading", "Read time and scroll", "How long each page was in view and how far people scrolled.", "partial", "Stored on raw view rows. No per-page summary route yet.", "see", "2", "/features/reading"),
  feature("journeys", "Page to page clicks and tool use", "Which internal links people follow and which on-site tools they use.", "live", "GET /api/v1/internal, /api/v1/links, /api/v1/components, and /api/v1/tools behind a read token.", "know", "2", "/features/journeys"),
  feature("post-scorecard", "Post scorecard", "Each post's day 1, 7 and 30 against your own median.", "live", postNote, "know", "launch", "/features/post-scorecard"),
  feature("campaign-links", "Campaign links", "First-party /go/x/slug redirects, 5-field UTMs, preview-bot isolation, and cookie-free _k landing joins.", "live", "GET and POST /api/v1/campaigns, /go/:channel/:slug, kokumi campaigns, kokumi link add|list|archive, and Dashboard Campaigns view.", "know", "launch", "/features/campaign-links"),
  feature("goals", "Goals", "Mark a form sent, a page reached or a tool used as a goal, with its source.", "live", "POST and GET /api/v1/goals with idempotency keys, x-kokumi-goal server header strip-and-capture, and kokumi goal add.", "know", "launch", "/features/goals"),
  feature("digest", "What moved digest", "An email or Slack note sent only when something changed vs your usual.", "planned", "Only an outside routine today, not in Kokumi.", "know", "launch", "/features/digest"),
  feature("data-health", "Data health alerts", "Speaks up when the page beacon breaks, like the Nov 25 outage.", "live", "/api/v1/health classifier canary, free-plan limit guards, and kokumi health.", "see", "launch", "/features/data-health"),
  feature("privacy", "Privacy", "Zero cookies, raw IPs dropped by default (RAW_IP_OPT_IN=false), daily rotating SHA-256 salt, and unlinked geo_hits.", "live", "Enforced in src/privacy.rs; verified via GET /api/v1/privacy.", "see", "launch", "/features/privacy"),
  ...plugFeatures,
];

export function featureByKey(key: string): Feature {
  const found = features.find((item) => item.key === key);
  if (!found) throw new Error(`Unknown feature: ${key}`);
  return found;
}

export function featureByPath(path: string): Feature | undefined {
  return features.find((item) => item.path === path);
}

export const groupLabel = {
  see: "See",
  know: "Know what worked",
  "plug-in": "Plug in",
} as const;
