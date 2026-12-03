export interface WayfindingDoor {
  readonly label: string;
  readonly detail: string;
  readonly href: string;
}

export interface WayfindingLane {
  readonly role: string;
  readonly summary: string;
  readonly doors: readonly WayfindingDoor[];
}

export const wayfinding = {
  title: "Choose Your Door",
  body: "Jump directly to the workflow that removes your current analytics blind spot.",
  lanes: [
    {
      role: "Marketers",
      summary: "Keep full visibility without cookie banners, scrubbed social links, or broken journeys.",
      doors: [
        { label: "Drop cookie banners", detail: "Count every visit without opt-in loss", href: "/features/privacy" },
        { label: "Survive social link scrubbers", detail: "First-party /go/ links and UTMs", href: "/features/campaign-links" },
        { label: "Track journeys and goals", detail: "Attach referrers and landing pages to conversions", href: "/features/goals" },
        { label: "Grade posts against your median", detail: "Day 1, 7, and 30 scorecards", href: "/features/post-scorecard" },
      ],
    },
    {
      role: "Tech Builders",
      summary: "Give your coding agent live, IP-verified site telemetry on infrastructure you own.",
      doors: [
        { label: "Separate AI reads from citations", detail: "IP-verified crawlers vs human clicks", href: "/features/ai-traffic" },
        { label: "Query traffic from your agent CLI", detail: "JSON CLI, /api/v1/*, and onboarding skill", href: "/docs/cli" },
        { label: "Deploy on your Cloudflare account", detail: "Single binary with kokumi onboard", href: "/docs/quickstart" },
        { label: "Inspect live fixture data", detail: "Browser dashboard and CLI JSON side by side", href: "/demo" },
      ],
    },
  ] as readonly WayfindingLane[],
};
