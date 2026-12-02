import { site } from "./site";

export const aiTrafficPath = "/features/ai-traffic";

export type Run = string | { href: string; text: string; feature?: string };

export type CopySection = {
  heading: string;
  paragraphs: Run[][];
  bullets?: Run[][];
};

const reddit = "https://www.reddit.com/r/AI_Agents/comments/1suii0a/how_do_you_know_if_your_site_traffic_is_from_ai/";
const umami = "https://github.com/umami-software/umami/issues/4815";
const sources = `${site.githubUrl}/blob/master/ranges/SOURCES.md`;

export const aiTrafficLead: Run[] = [
  "See whether AI tools used a page for Training Harvest, fetched it via Live Retrieval, or sent Confirmed Referrals back to your site, joined per page without D1 schema migrations.",
];

export const aiTrafficSections: CopySection[] = [
  {
    heading: "Why a page script shows nothing",
    paragraphs: [
      [
        "Most crawlers never run JavaScript, so a script on the page records no visit. Publishers describe work ",
        { href: reddit, text: "getting scraped but showing zero referral traffic" },
        " (r/AI_Agents, 2026). Umami drops a request its bot list flags and keeps nothing (",
        { href: umami, text: "Umami issue 4815" },
        ", opened Nov 25, 2026). A user agent that says GPTBot is not proof. That same thread says about a quarter of claimed GPTBot hits failed an IP check. That share is theirs, not a Kokumi measurement.",
      ],
    ],
  },
  {
    heading: "What is counted today",
    paragraphs: [
      [
        "On your Cloudflare Worker, Kokumi counts the request for the page, for the markdown twin (.md), and for llms.txt. The count happens at the edge, before any script on the page runs.",
      ],
      [
        "If the user agent names an agent Kokumi knows, Kokumi checks the client IP against that operator's published list, the files in ",
        { href: sources, text: "ranges/" },
        ". A match is stored as a verified agent. A miss is stored as claimed: the IP was outside the list, there was no client IP, or the operator publishes no list. The row keeps the day, the path, the operator, and the product. It does not keep the IP, the user-agent text, a cookie, or an id. Kokumi does not verify by network owner (ASN).",
      ],
    ],
  },
  {
    heading: "Verified and claimed",
    paragraphs: [
      [
        "Verified means the IP was on the published list. Claimed means the name did not pass that check. The user agent alone is never enough, so claimed reads stay quarantined from verified ledgers.",
      ],
      [
        { href: "/ai-traffic/agents/claudebot", text: "ClaudeBot" },
        " stays claimed. Anthropic publishes no ranges for it. Claude-User and Claude-SearchBot are checked against Anthropic's published outbound addresses. The lists in the repo were fetched on Oct 17, 2026.",
      ],
    ],
  },
  {
    heading: "Training Harvest, Live Retrieval, and Confirmed Referrals",
    paragraphs: [
      [
        "Kokumi separates verified agents by intent without blending search indexers into retrieval. Training Harvest tracks GPTBot and ClaudeBot. Live Retrieval tracks OAI-SearchBot, ChatGPT-User, Perplexity-User, Claude-User, Claude-SearchBot, and Google-user-triggered. PerplexityBot, Googlebot, and Bingbot stay in their own indexer bucket.",
      ],
      [
        "Page counts fold .md twin rollup paths (/page.md and /page/index.md) into their canonical URL while keeping /llms.txt separate as the site-level index. The ",
        { href: "/ai-traffic/agents", text: "agent directory" },
        " lists each product and whether a published IP list exists.",
      ],
    ],
  },
  {
    heading: "People who arrive and causal upper bounds",
    paragraphs: [
      [
        "Confirmed Referrals come from the page beacon via referrer host or ?ref= / utm_source tags (chatgpt.com, perplexity.ai, claude.ai, copilot.microsoft.com, gemini.google.com, you.com, phind.com). Direct human visits on day d match only unconsumed verified retrieval reads on day d or d-1, giving a causal cited_likely_max upper bound.",
      ],
    ],
  },
  {
    heading: "Read versus cited per page",
    paragraphs: [
      [
        "GET /api/v1/citations joins edge reads and referrals in Worker RAM with ?state= filtering and opt-in ?meta=1 provenance. Run kokumi citations in the CLI or open the Dashboard Per-Page Read vs. Cited ledger for state filters and one-click sponsor exports in Markdown and JSON.",
      ],
    ],
  },
];
