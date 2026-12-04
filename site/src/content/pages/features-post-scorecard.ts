import type { PageCopy } from "../../domain/page-copy";
import { postScorecardCliSnippet, postScorecardLead, postScorecardMetaSnippet, postScorecardPath } from "../post-scorecard";

export const featuresPostScorecardPage: PageCopy = {
  path: postScorecardPath,
  lead: postScorecardLead,
  sections: [
    {
      heading: "Score a post with the CLI, dashboard, and API",
      body: "Add optional <meta name=\"kokumi:label\"> (post, product, or offer), <meta name=\"kokumi:publishedAt\">, and <meta name=\"kokumi:title\"> tags on any page. visit.js sends them on POST /api/hit, the Worker stores them in D1, and GET /api/v1/posts serves them to kokumi post and the self-hosted dashboard, joining against /api/v1/counts and your completed-day site median.",
      bullets: [
        "Immature windows report pending with the target checkpoint date instead of projecting partial numbers.",
        "Posts missing a publish timestamp report undated; checkpoints older than the counts window report outside.",
        "Filter GET /api/v1/posts by path or label to stay under the 500-row response cap.",
      ],
      code: {
        lang: "sh",
        snippet: postScorecardCliSnippet,
      },
    },
    {
      heading: "Opt-in metadata, never sitemap crawling",
      body: "Kokumi does not discover posts by crawling your sitemap or guessing URL patterns. A page that sends no kokumi:* meta tags stays a regular page in your counts. You decide which URLs are posts, products, or offers.",
      code: {
        lang: "html",
        snippet: postScorecardMetaSnippet,
      },
    },
    {
      heading: "Current scope",
      body: "Post scorecard is live in the CLI and self-hosted dashboard, joining post metadata with daily counts.",
      bullets: [
        "No server-side scorecard aggregation endpoint yet: Day 1, 7, and 30 math runs in the CLI and dashboard against /api/v1/counts.",
        "If a post's Day 1 or Day 30 falls outside the fetched counts window, the checkpoint returns outside rather than querying an archival rollup.",
        "Legacy <meta name=\"kokumi:published\"> is accepted by visit.js as a fallback for kokumi:publishedAt.",
      ],
    },
  ],
};
