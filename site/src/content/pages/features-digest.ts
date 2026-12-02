import type { PageCopy } from "../../domain/page-copy";

export const featuresDigestPage: PageCopy = {
  path: "/features/digest",
  lead: "Get a note only when traffic actually moves relative to your usual baseline, instead of another scheduled email full of flat charts. Native email and Slack delivery are not shipped yet; today Kokumi gives you the anomaly command and a copyable schedule you can wire into cron, systemd, or an assistant.",
  sections: [
    {
      heading: "Run the delta check yourself today",
      body: "The underlying change detector is already live in the CLI. kokumi moved compares recent page counts against your baseline median and returns a compact JSON envelope capped by --budget. kokumi digest on prints a ready-to-paste cron line and systemd OnCalendar unit wrapping that command.",
      bullets: [
        "Daily schedule wraps kokumi moved --since yesterday --budget 2k.",
        "Weekly schedule wraps kokumi moved --since 7d --budget 2k.",
        "Kokumi never installs background OS daemons automatically; you review and enable the schedule yourself.",
      ],
      code: {
        lang: "sh",
        snippet: "kokumi moved --since yesterday --budget 2k --site main\nkokumi digest on --schedule daily",
      },
    },
    {
      heading: "What is not shipped yet",
      body: "Today a digest only exists as an outside routine you run yourself. None of the delivery or suppression plumbing lives inside the Kokumi Worker yet.",
      bullets: [
        "No built-in email sender or SMTP/API mail integration.",
        "No Slack webhook, bot, or chat delivery adapter.",
        "No Cloudflare Cron Trigger inside the collector Worker to evaluate baselines automatically.",
        "No server-side quiet threshold that suppresses delivery when nothing moved.",
      ],
    },
  ],
};
