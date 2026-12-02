import type { PageCopy } from "../../domain/page-copy";

export const featuresShareLinksPage: PageCopy = {
  path: "/features/share-links",
  lead: "Drop a read-only analytics board into a blog post, investor update, or client report without exposing your private API token. Live public share links are not shipped yet because they require a separate scoped read-only token that does not exist yet.",
  sections: [
    {
      heading: "Share verified numbers safely today",
      body: "Until live share URLs exist, export a clean snapshot from the self-hosted dashboard. Every dashboard view includes Copy Markdown and Copy JSON proof export buttons that serialize the current numbers to your clipboard with zero credentials attached. You can also inspect the static fixture board at /demo.",
      bullets: [
        "Use Copy proof in the self-hosted dashboard to paste a clean Markdown or JSON summary into a post, PR, or client email.",
        "Pull aggregate counts server-side when you want to commit a static JSON snapshot into a repo.",
        "Keep READ_TOKEN strictly on localhost or server-side scripts, never in browser JavaScript.",
      ],
      code: {
        lang: "sh",
        snippet: 'curl -sS -H "Authorization: Bearer $READ_TOKEN" "https://example.com/api/v1/counts?days=7" > counts-snapshot.json',
      },
    },
    {
      heading: "Why you cannot fake this with your current read token",
      body: "Your existing Worker READ_TOKEN unlocks every read route on the instance, including /api/v1/views, /api/v1/health, and /api/v1/privacy. Embedding it in a public page or URL would hand visitors full API access and let anyone burn your Cloudflare quota.",
    },
    {
      heading: "What is not shipped yet",
      body: "Public share links are planned and require new auth and route boundaries in the Worker and dashboard.",
      bullets: [
        "No separate, revocable, read-only share token scoped to public aggregate routes.",
        "No public /share/<token> board route in the dashboard Worker.",
        "No per-link expiration, panel allowlist, or rate limit isolated from your private API quota.",
      ],
    },
  ],
};
