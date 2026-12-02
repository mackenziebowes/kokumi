import type { DocSpec } from "../domain/doc-page";

export const edgeAnalyticsPath = "/features/edge-analytics";

export const edgeAnalyticsSpec: DocSpec = {
  path: edgeAnalyticsPath,
  description: "Count pages, .md twins, and llms.txt at Cloudflare's edge and separate people from verified and claimed AI agents.",
  lead: [
    "Every HTML page, ",
    { text: ".md", code: true },
    " twin, and ",
    { text: "llms.txt", code: true },
    " response is counted at the edge in ",
    { text: "hits", code: true },
    ", while browsers confirm themselves cleanly through ",
    { text: "/visit.js", code: true },
    ".",
  ],
  keyFacts: [
    { label: "Caller bands", value: "4 audiences" },
    { label: "Edge row PII", value: "0 (no IP, UA, cookie)" },
    { label: "Verified IP lists", value: "OpenAI, Google, Perplexity, Bing" },
    { label: "External host fallback", value: "visit.js CORS beacon" },
  ],
  sections: [
    {
      id: "caller-bands",
      heading: "Four distinct caller bands",
      paragraphs: [
        [
          "Kokumi refuses to merge confirmed humans with unverified bots. Every count carries its confidence band in both ",
          { text: "/api/v1/counts", code: true },
          " and ",
          { text: "kokumi moved", code: true },
          ".",
        ],
      ],
      table: {
        headers: ["Caller band", "Source", "How Kokumi decides"],
        rows: [
          ["People", "POST /api/hit", "Page script executed in the visitor browser (visits + views)"],
          ["Verified agent", "Edge Worker", "IP matches the operator's published CIDR range in ranges/"],
          ["Claimed agent", "Edge Worker", "User-Agent names a known bot outside verified IP ranges"],
          ["Unconfirmed browser", "Edge Worker", "Browser-shaped User-Agent at edge without a verified IP match"],
        ],
      },
    },
    {
      id: "why-ip-lists",
      heading: "IP-list verification beats ASN and UA guessing",
      paragraphs: [
        [
          "User-Agent strings can be spoofed in one curl flag, and cloud ASNs mix crawlers with scrapers. ",
          { text: "classify.rs", code: true },
          " checks source IPs strictly against operator-published prefixes (OpenAI, Google, Perplexity, Bing) without writing those IPs into ",
          { text: "hits", code: true },
          ".",
        ],
      ],
    },
    {
      id: "progressive-enhancement",
      heading: "Progressive enhancement across hosts",
      paragraphs: [
        [
          "Run Kokumi on Cloudflare in front of your origin to unlock full edge agent and ",
          { text: ".md", code: true },
          " counting. On external hosts (Shopify, Squarespace, Wix, WordPress), point ",
          { text: "<script src=\".../visit.js\" data-endpoint=\"...\" defer></script>", code: true },
          " at your Worker for CORS beacon tracking.",
        ],
      ],
    },
  ],
  faqs: [
    {
      q: "Why does Kokumi separate verified agents from claimed agents?",
      a: "Any script can set a known bot User-Agent string. Kokumi only marks an agent as verified when the source IP matches the operator's published CIDR range in ranges/.",
    },
    {
      q: "Does the edge Worker store visitor IP addresses?",
      a: "No. classify.rs checks the IP in memory against operator CIDR ranges and writes only the caller band and path to hits, with no IP, user-agent text, cookie, or id.",
    },
    {
      q: "Can I use edge analytics on Shopify, Squarespace, or WordPress?",
      a: "External origins that do not proxy HTML through Cloudflare can load /visit.js over CORS to count people in hits, while full edge agent and .md counting runs when Cloudflare sits in front of your origin.",
    },
  ],
  related: [
    { href: "/features/ai-traffic", label: "AI traffic and citations" },
    { href: "/demo", label: "Live fixture demo" },
    { href: "/docs/self-hosting", label: "Self-hosting guide" },
  ],
};
