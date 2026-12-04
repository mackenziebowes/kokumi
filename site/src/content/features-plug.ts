import { feature, type Feature } from "../domain/feature";

export const plugFeatures: Feature[] = [
  feature("api", "Read API", "JSON routes for counts, hits, views, links, internal clicks and tools, behind a read token.", "live", "/api/v1 with a bearer read token.", "plug-in", "launch", "/features/api"),
  feature("cli", "CLI and agent skills", "JSON CLI plus read and onboarding skills so your assistant can install and query Kokumi.", "live", "20 live commands in cli/: JSON envelopes, read and onboarding skills, cost guards.", "plug-in", "launch", "/features/cli"),
  feature("share-links", "Public share links", "A read-only board you can drop in a post or a client report.", "planned", "Needs a separate read-only share token.", "plug-in", "launch", "/features/share-links"),
  feature("multi-site", "Many sites, one deploy", "Run every site from one deploy and one dashboard.", "planned", "Today: one Worker, database and token per site.", "plug-in", "launch", "/features/multi-site"),
  feature("import", "Umami and Plausible importer", "Bring your history with you when you switch.", "live", "Umami and Plausible CSV and JSON importer via kokumi import and POST /api/v1/import.", "plug-in", "launch", "/features/import"),
  feature("deploy", "One-click deploy", "A Deploy to Cloudflare button and one script tag.", "planned", "Today: wrangler deploy plus schema steps in the README.", "plug-in", "launch", "/deploy"),
  feature("self-hosting", "Self-hosted & open source", "MIT-licensed Rust Worker + D1 on your own Cloudflare account at $0 SaaS cost.", "live", "Deploy with wrangler and D1 via /docs/self-hosting.", "plug-in", "launch", "/docs/self-hosting"),
  feature("hosted", "Hosted Kokumi", "Managed cloud hosting.", "deciding", "Does not exist. Waitlist only until decided.", "plug-in", "launch", "/waitlist"),
];
