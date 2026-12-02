import type { Run } from "./ai-traffic";

export const sampleIntro: Run[] = [
  "mackenziebowes.com only, Nov 17 to Nov 30, 2026, from Kokumi's read API, pulled Nov 30, 2026 around 10:15 AM Pacific. One site. Not a benchmark, not a customer result, and not the demo.",
];

export const sampleRows: { label: string; value: string }[] = [
  { label: "Verified agent requests, including search crawlers", value: "1,215" },
  { label: "PerplexityBot", value: "300" },
  { label: "OAI-SearchBot", value: "259" },
  { label: "Bingbot", value: "257" },
  { label: "Googlebot", value: "186" },
  { label: "GPTBot", value: "136" },
  { label: "ChatGPT-User", value: "74" },
  { label: "ClaudeBot", value: "Claimed only. No count in this pull." },
  { label: "Markdown twin requests, all audiences", value: "4,713" },
  { label: "People views tagged chatgpt-com", value: "15" },
];

export const sampleNote: Run[] = [
  "ChatGPT adds the chatgpt-com tag itself. Those 15 views are people, not a citation report. The 4,713 twin requests are every audience, not agents alone. The public ",
  { href: "/demo", text: "demo" },
  " is fixture data, with no read token in the browser. Per-page read vs. cited joins now run live via GET /api/v1/citations, kokumi citations, and the Dashboard ledger.",
];

export const aiTrafficFaq: { q: string; a: Run[] }[] = [
  {
    q: "Can a page script see AI crawlers?",
    a: ["No. Most crawlers never run JavaScript. Kokumi counts the request at the edge."],
  },
  {
    q: "What does verified mean?",
    a: ["The client IP was on the operator's published list. The user agent only chooses which list to check."],
  },
  {
    q: "Why is ClaudeBot claimed?",
    a: ["Anthropic publishes no IP ranges for ClaudeBot. Kokumi does not mark it verified."],
  },
  {
    q: "Can I see pages that were read but not cited?",
    a: ["Yes. GET /api/v1/citations, kokumi citations, and the Dashboard Per-Page Read vs. Cited ledger highlight zero-click absorption, converting pages, .md twin rollup, and one-click sponsor exports."],
  },
  {
    q: "Are Googlebot and Bingbot in the 1,215?",
    a: ["Yes. When their IP matches, they are stored as verified agents, in the same audience as the chat products."],
  },
];

export const aiTrafficLinks: { href: string; text: string; feature?: string }[] = [
  { href: "/ai-traffic", text: "AI traffic hub" },
  { href: "/ai-traffic/agents", text: "Agent directory" },
  { href: "/features/edge-analytics", text: "People vs agents", feature: "edge-analytics" },
  { href: "/features/dashboard", text: "Dashboard", feature: "dashboard" },
  { href: "/features/privacy", text: "Privacy", feature: "privacy" },
  { href: "/solutions/publishers", text: "Publishers" },
  { href: "/vs/umami", text: "Kokumi vs Umami" },
  { href: "/vs/plausible", text: "Kokumi vs Plausible" },
  { href: "/vs/google-analytics", text: "Kokumi vs Google Analytics" },
  { href: "/vs", text: "All comparisons" },
  { href: "/docs", text: "Docs" },
  { href: "/changelog", text: "Changelog" },
  { href: "/demo", text: "Demo" },
];
