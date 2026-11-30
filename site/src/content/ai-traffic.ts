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
  "You want to know whether an AI tool read a page, cited it, and sent a person. Kokumi collects those reads and checks the IP. It does not yet put reads next to citations for each page.",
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
        "Verified means the IP was on the published list. Claimed means the name did not pass that check. The user agent alone is never enough.",
      ],
      [
        { href: "/ai-traffic/agents/claudebot", text: "ClaudeBot" },
        " stays claimed. Anthropic publishes no ranges for it. Claude-User and Claude-SearchBot are checked against Anthropic's published outbound addresses. The lists in the repo were fetched on Oct 17, 2026.",
      ],
    ],
  },
  {
    heading: "Product names, not purposes",
    paragraphs: [
      [
        "Kokumi stores the product name: GPTBot, ChatGPT-User, OAI-SearchBot, ClaudeBot, Claude-User, Claude-SearchBot, PerplexityBot, Perplexity-User, Googlebot, Google-user-triggered, and Bingbot. Google-user-triggered covers Google-Read-Aloud and FeedFetcher-Google.",
      ],
      [
        "Publishers often want four piles: training, search indexing, a fetch while someone is asking, and a person who clicked through. Kokumi does not sort rows into those piles. The ",
        { href: "/ai-traffic/agents", text: "agent directory" },
        " lists each product and whether a published list exists.",
      ],
    ],
  },
  {
    heading: "People who arrive",
    paragraphs: [
      [
        "A person is a separate count, from the page beacon. Kokumi keeps the referrer host and one tag, from ?ref= or utm_source. It does not keep utm_medium, utm_campaign, or utm_content. An agent fetch of a URL and a later visit by a person are not joined.",
      ],
    ],
  },
  {
    heading: "Read versus cited",
    paragraphs: [
      [
        "Joining those two counts, per page, is the report this feature is for. It is not built. Partly live means collection and IP verification. It does not mean you can open a page and see reads beside citations.",
      ],
    ],
  },
];
