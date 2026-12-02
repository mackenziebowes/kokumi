import type { PageCopy } from "../../domain/page-copy";

export const featuresMultiSitePage: PageCopy = {
  path: "/features/multi-site",
  lead: "Run every site you own from one Cloudflare deploy and one dashboard view. Multi-tenant hosting is not shipped yet; today each site gets its own Worker, D1 database, and read token, while the CLI already manages multiple sites from one local config.",
  sections: [
    {
      heading: "Switch between sites today in the CLI",
      body: "Your local Kokumi CLI config (stored at chmod 600) already supports multiple named sites with separate URLs and tokens. Register each deployed site once with kokumi init, then target any of them with --site <name> across read, health, and setup commands.",
      bullets: [
        "Keep one default_site for daily checks and override with --site for everything else.",
        "Read tokens stay isolated per site entry and are redacted in logs and error output.",
        "Each site's Worker and D1 database remain completely isolated on your Cloudflare account.",
      ],
      code: {
        lang: "sh",
        snippet: 'kokumi init --site blog --url https://blog.example.com --token "<BLOG_READ_TOKEN>"\nkokumi init --site docs --url https://docs.example.com --token "<DOCS_READ_TOKEN>"\nkokumi health --site blog\nkokumi moved --since 7d --site docs',
      },
    },
    {
      heading: "What is not shipped yet",
      body: "Single-deploy multi-site is planned and has not been built. Running three sites today means deploying three Workers and three D1 databases.",
      bullets: [
        "No site_id column or tenant partitioning inside a shared D1 schema.",
        "No hostname-based routing in the collector Worker to fan multiple domains into one deploy.",
        "No site switcher or cross-site rollup screen in the self-hosted dashboard.",
        "No single token or RBAC layer spanning multiple sites.",
      ],
    },
  ],
};
