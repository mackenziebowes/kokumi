import { feature, type Feature } from "../domain/feature";

const repo = "https://github.com/mackenziebowes/kokumi";

const postNote =
  "The page script sends an optional label (post, product, or offer), title, and publish time. Kokumi stores that as its own record and joins day 1, 7, and 30 onto existing path counts. A page that sends nothing stays a page. PR #3.";

export const features: Feature[] = [
  feature("edge-analytics", "People vs agents at the edge", "Every page, .md twin and llms.txt request counted at Cloudflare's edge, split into people, verified agents, claimed agents, unconfirmed browsers.", "live", "Slice 1 counts. classify.rs.", "see", "launch", "/features/edge-analytics"),
  feature("ai-traffic", "AI traffic", "Which AI agents read you, verified against operators' published IP lists, and which AI tools sent people over.", "partial", "Collection and verification live in ranges/. Read vs cited per page is not built yet.", "see", "launch", "/features/ai-traffic"),
  feature("dashboard", "Dashboard", "One screen per site: people today vs usual, top pages, sources, agents.", "live", "Self-hosted Cloudflare Worker in dashboard/: counts, posts, health, privacy, proof export, and CLI parity.", "see", "launch", "/features/dashboard", `${repo}/pull/1`),
  feature("reading", "Read time and scroll", "How long each page was in view and how far people scrolled.", "partial", "Stored on raw view rows. No per-page summary route yet.", "see", "2", "/features/reading"),
  feature("journeys", "Page to page clicks and tool use", "Which internal links people follow and which on-site tools they use.", "live", "/internal, /links and /tools routes.", "know", "2", "/features/journeys"),
  feature("post-scorecard", "Post scorecard", "Each post's day 1, 7 and 30 against your own median.", "building", postNote, "know", "launch", "/features/post-scorecard", `${repo}/pull/3`),
  feature("campaign-links", "Campaign links", "Full UTM fields plus tagged short links on your own domain (/go/x/slug).", "partial", "Only ?ref= or utm_source is kept today, as one tag.", "know", "launch", "/features/campaign-links"),
  feature("goals", "Goals", "Mark a form sent, a page reached or a tool used as a goal, with its source.", "live", "POST and GET /api/v1/goals with idempotency keys and kokumi goal add.", "know", "launch", "/features/goals"),
  feature("digest", "What moved digest", "An email or Slack note sent only when something changed vs your usual.", "planned", "Only an outside routine today, not in Kokumi.", "know", "launch", "/features/digest"),
  feature("data-health", "Data health alerts", "Speaks up when the page beacon breaks, like the Nov 25 outage.", "live", "/api/v1/health classifier canary, free-plan limit guards, and kokumi health.", "see", "launch", "/features/data-health"),
  feature("api", "Read API", "JSON routes for counts, hits, views, links, internal clicks and tools, behind a read token.", "live", "/api/v1 with a bearer read token.", "plug-in", "launch", "/features/api"),
  feature("cli", "CLI and agent skills", "JSON CLI plus read and onboarding skills so your assistant can install and query Kokumi.", "live", "15 live commands in cli/: JSON envelopes, read and onboarding skills, cost guards.", "plug-in", "launch", "/features/cli"),
  feature("share-links", "Public share links", "A read-only board you can drop in a post or a client report.", "planned", "Needs a separate read-only share token.", "plug-in", "launch", "/features/share-links"),
  feature("multi-site", "Many sites, one deploy", "Run every site from one deploy and one dashboard.", "planned", "Today: one Worker, database and token per site.", "plug-in", "launch", "/features/multi-site"),
  feature("import", "Umami and Plausible importer", "Bring your history with you when you switch.", "live", "Umami and Plausible CSV and JSON importer via kokumi import and POST /api/v1/import.", "plug-in", "launch", "/features/import"),
  feature("deploy", "One-click deploy", "A Deploy to Cloudflare button and one script tag.", "planned", "Today: wrangler deploy plus schema steps in the README.", "plug-in", "launch", "/deploy"),
  feature("privacy", "Privacy", "Zero cookies, raw IPs dropped by default (RAW_IP_OPT_IN=false), daily rotating SHA-256 salt, and unlinked geo_hits.", "live", "Enforced in src/privacy.rs; verified via GET /api/v1/privacy.", "see", "launch", "/features/privacy"),
  feature("hosted", "Hosted Kokumi", "We run it for you.", "deciding", "Does not exist. Waitlist only until decided.", "plug-in", "launch", "/waitlist"),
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
