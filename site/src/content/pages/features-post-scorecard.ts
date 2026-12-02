import type { PageCopy } from "../../domain/page-copy";

export const featuresPostScorecardPage: PageCopy = {
  path: "/features/post-scorecard",
  lead: "Compare every published post's Day 1, Day 7, and Day 30 readership against your own site's daily median instead of vanity totals. The metadata endpoint, CLI scorecard, and dashboard panel are live in progress under PR #3; full rollout and server-side rollups are still being finished.",
  sections: [
    {
      heading: "Score a post today with the CLI and API",
      body: "When a page sends optional metadata (a label of post, product, or offer, plus a title and publish timestamp), Kokumi stores it in D1 and serves it on GET /api/v1/posts. Today you can score any recorded post from the CLI or inspect it in the self-hosted dashboard, where both join /api/v1/posts with /api/v1/counts against your completed-day site median.",
      bullets: [
        "Immature windows report pending with the target UTC date instead of projecting partial numbers.",
        "Posts missing a publish timestamp report undated; checkpoints older than the counts window report outside.",
        "Filter GET /api/v1/posts by path or label to stay under the 500-row response cap.",
      ],
      code: {
        lang: "sh",
        snippet: 'kokumi post /blog/launch --site main\ncurl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/posts?label=post"',
      },
    },
    {
      heading: "Opt-in metadata, never sitemap crawling",
      body: "Kokumi does not discover posts by crawling your sitemap or guessing URL patterns. A page that sends no label or publish time stays a regular page in your counts. You decide which URLs are posts, products, or offers.",
    },
    {
      heading: "What is not shipped yet",
      body: "Post scorecard is still marked In progress (PR #3) while the beacon contract and aggregation path settle.",
      bullets: [
        "No server-side scorecard endpoint yet: Day 1, 7, and 30 math runs in the CLI and dashboard against /api/v1/counts.",
        "If a post's Day 1 or Day 30 falls outside the fetched counts window, the checkpoint returns outside rather than querying an archival rollup.",
        "Final page-script metadata attributes and default snippet wiring are still being finalized in PR #3.",
      ],
    },
  ],
};
