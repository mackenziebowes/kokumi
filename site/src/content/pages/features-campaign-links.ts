import type { PageCopy } from "../../domain/page-copy";

export const featuresCampaignLinksPage: PageCopy = {
  path: "/features/campaign-links",
  lead: "Today Kokumi keeps the referrer host and one source tag from ?ref= or utm_source. Full UTM fields and tagged short links on your own domain (/go/x/slug) are not built yet.",
  sections: [
    {
      heading: "What is live today: referrer host plus one normalized tag",
      body: "When a visitor arrives with ?ref= or utm_source=, Kokumi extracts that single tag alongside the referrer host. Dots are normalized to dashes so links from tools like ChatGPT (utm_source=chatgpt.com) are stored cleanly as chatgpt-com.",
      bullets: [
        "Reads ?ref= first, falling back to utm_source=.",
        "Keeps the referrer host alongside the single tag on page beacon hits.",
        "Normalizes dots to dashes (for example, utm_source=chatgpt.com becomes chatgpt-com).",
      ],
      code: {
        lang: "sh",
        snippet: "https://example.com/pricing?ref=newsletter\nhttps://example.com/pricing?utm_source=chatgpt.com",
      },
    },
    {
      heading: "What is not built yet",
      body: "If you need multi-parameter campaign breakdowns or branded short redirects today, Kokumi does not ship them yet. Those fields are dropped rather than stored.",
      bullets: [
        "utm_medium, utm_campaign, and utm_content are not kept yet.",
        "Tagged short links on your own domain (/go/x/slug) are not built yet.",
        "Agent edge fetches and later human visits are kept separate and are not joined.",
      ],
    },
  ],
};
