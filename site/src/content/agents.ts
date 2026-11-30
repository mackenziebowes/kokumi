export type AgentRecord = {
  slug: string;
  name: string;
  operator: string;
  token: string;
  verifiable: boolean;
  ranges: string;
};

export const agents: AgentRecord[] = [
  { slug: "gptbot", name: "GPTBot", operator: "OpenAI", token: "gptbot", verifiable: true, ranges: "openai.com/gptbot.json" },
  { slug: "chatgpt-user", name: "ChatGPT-User", operator: "OpenAI", token: "chatgpt-user", verifiable: true, ranges: "openai.com/chatgpt-user.json" },
  { slug: "oai-searchbot", name: "OAI-SearchBot", operator: "OpenAI", token: "oai-searchbot", verifiable: true, ranges: "openai.com/searchbot.json" },
  { slug: "googlebot", name: "Googlebot", operator: "Google", token: "googlebot", verifiable: true, ranges: "developers.google.com/.../googlebot.json" },
  { slug: "google-user-triggered", name: "Google-user-triggered", operator: "Google", token: "google-read-aloud, feedfetcher-google", verifiable: true, ranges: "developers.google.com user-triggered fetchers and special crawlers" },
  { slug: "bingbot", name: "Bingbot", operator: "Microsoft", token: "bingbot", verifiable: true, ranges: "bing.com/toolbox/bingbot.json" },
  { slug: "perplexitybot", name: "PerplexityBot", operator: "Perplexity", token: "perplexitybot", verifiable: true, ranges: "perplexity.com/perplexitybot.json" },
  { slug: "perplexity-user", name: "Perplexity-User", operator: "Perplexity", token: "perplexity-user", verifiable: true, ranges: "perplexity.com/perplexity-user.json" },
  { slug: "claudebot", name: "ClaudeBot", operator: "Anthropic", token: "claudebot", verifiable: false, ranges: "none published" },
  { slug: "claude-user", name: "Claude-User", operator: "Anthropic", token: "claude-user", verifiable: true, ranges: "docs.anthropic.com/en/api/ip-addresses (outbound)" },
  { slug: "claude-searchbot", name: "Claude-SearchBot", operator: "Anthropic", token: "claude-searchbot", verifiable: true, ranges: "docs.anthropic.com/en/api/ip-addresses (outbound)" },
];
