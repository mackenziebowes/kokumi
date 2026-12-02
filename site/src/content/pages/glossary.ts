import type { PageCopy } from "../../domain/page-copy";

export const glossaryPage: PageCopy = {
  path: "/glossary",
  lead: "Exact definitions for Kokumi's traffic classes, storage primitives, and edge mechanics. Each term maps directly to behavior in src/classify.rs, src/privacy.rs, and schema.sql.",
  sections: [
    {
      heading: "Traffic classification buckets",
      body: "Every request passing through the Worker edge classifier lands in one explicit bucket so AI traffic never inflates human totals.",
      bullets: [
        "Verified AI: an automated AI agent whose request IP matches an operator's published IP range in ranges/ (see ranges/SOURCES.md). Verified strictly by published IP list, never by ASN or user-agent string alone.",
        "Claimed AI: a request whose user-agent claims to be a known AI crawler or agent, but whose source IP is not in that operator's published IP list.",
        "Unconfirmed browser: an edge HTTP request that looks like a browser at the network layer but has not fired the JavaScript page beacon (/api/hit), such as headless scrapers, prefetchers, or readers with scripts blocked.",
      ],
    },
    {
      heading: "Content and collection primitives",
      body: "Kokumi measures both machine-readable edge files and human browser sessions without conflating them.",
      bullets: [
        "Markdown twin: a .md version of a page (alongside llms.txt) served for LLMs and agents. Kokumi counts .md twin fetches at the edge as their own file kind alongside HTML pages.",
        "Beacon: the lightweight browser script (/visit.js) that posts to /api/hit and /api/engaged when a real human loads and reads a page. Beacon totals are Kokumi's people count.",
      ],
    },
    {
      heading: "Privacy and deployment architecture",
      body: "Two core mechanics define what Kokumi can see and what it refuses to retain.",
      bullets: [
        "Daily rotating salt: the VISITOR_SALT Worker secret combined with the current UTC date (YYYY-MM-DD), IP, and user-agent inside SHA-256(VISITOR_SALT || UTC_DAY || ip || ua) to produce a 12-byte visitor key that automatically expires at 00:00 UTC.",
        "Edge aperture: running the Kokumi Worker on a Cloudflare route directly in front of your origin so every HTTP request passes through the Rust classifier before reaching static assets.",
      ],
    },
  ],
};
