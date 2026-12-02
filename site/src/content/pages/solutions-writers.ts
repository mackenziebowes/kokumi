import type { PageCopy } from "../../domain/page-copy";

export const solutionsWritersPage: PageCopy = {
  path: "/solutions/writers",
  lead: "See whether a new post landed, which pages moved this week, and whether AI tools are reading your work. Kokumi runs on your Cloudflare account at $0 SaaS cost with no cookie banner to maintain.",
  sections: [
    {
      heading: "Know what moved without babysitting a dashboard",
      body: "Kokumi counts people via a page beacon and counts .md twins, llms.txt, and AI agents at the Cloudflare edge. Check your self-hosted dashboard or run one CLI command to see what beat your baseline median.",
      bullets: [
        "View people today versus usual, top pages, sources, and agents on one screen in dashboard/.",
        "Pull movers in a token-budgeted JSON envelope with kokumi moved for your terminal or AI assistant.",
        "Import existing Umami or Plausible daily history via kokumi import so you do not start from zero.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi moved --since 7d --budget 2k",
      },
    },
    {
      heading: "Track posts, internal clicks, and signups",
      body: "Mark a newsletter form, offer page, or on-site tool as a goal with its referring source. You can also see which internal links readers follow between posts via /api/v1/internal and /api/v1/links.",
      bullets: [
        "Goals are live via POST /api/v1/goals and kokumi goal add.",
        'Post scorecard (Day 1, 7, and 30 against your median) is live via optional page metadata (<meta name="kokumi:label"> / <meta name="kokumi:publishedAt">) rather than crawling a sitemap.',
        "Read time and scroll depth are stored on raw view rows; per-page summary routes are not shipped yet.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi post /blog/launch --site main",
      },
    },
    {
      heading: "Honest gaps before you switch",
      body: "Kokumi is self-hosted today via wrangler and Cloudflare D1. Plan around these gaps if you need them right away.",
      bullets: [
        "Campaign links keep only ?ref= or utm_source as a single tag today; full UTM fields and /go/x/slug short links are partial.",
        "Native email or Slack digests are planned; kokumi digest on --schedule daily renders local cron or systemd units for your own runner.",
        "Hosted Kokumi does not exist yet, so there is no cloud account to log into.",
      ],
    },
  ],
};
