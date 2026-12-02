import type { PageCopy } from "../../domain/page-copy";

export const solutionsSmallBusinessPage: PageCopy = {
  path: "/solutions/small-business",
  lead: "Know which pages and sources bring real leads without adding a cookie banner or paying a monthly analytics fee. Kokumi runs on your Cloudflare account and ties form submissions, confirmation pages, and tool usage back to their source.",
  sections: [
    {
      heading: "Prove which pages bring leads",
      body: "Skip sprawling enterprise dashboards. Kokumi gives you one self-hosted screen showing people today versus usual, top pages, referring sources, and goal completions.",
      bullets: [
        "Mark a contact form, thank-you page, or quote tool as a goal with its source.",
        "See which internal links move visitors from landing pages to offer pages.",
        "Bring prior history from Umami or Plausible via kokumi import.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi goal add signup --kind path --target /thanks --dry-run",
      },
    },
    {
      heading: "Privacy that stays out of your customers' way",
      body: "Kokumi sets zero cookies and drops raw IP addresses by default (RAW_IP_OPT_IN=false). Your pages stay fast, and you can print a live table of stored versus omitted fields whenever a customer or auditor asks.",
      bullets: [
        "A daily UTC rotating SHA-256 salt prevents cross-day tracking.",
        "City totals live in a detached geo_hits table with no link back to a reader.",
        "Confirm your live Worker configuration anytime with kokumi privacy --table.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi privacy --table",
      },
    },
    {
      heading: "Deploy now or wait for hosted",
      body: "Hosted Kokumi does not exist yet. Check which path fits how your site is managed today.",
      bullets: [
        "Deploy today if you or your developer already use Cloudflare and can run wrangler deploy plus D1 setup.",
        "Join the hosted waitlist (/waitlist) if you want a cloud account you can log into without touching Cloudflare.",
        "Campaign tracking keeps only ?ref= or utm_source today, so full multi-parameter UTM attribution is not ready yet.",
      ],
    },
  ],
};
