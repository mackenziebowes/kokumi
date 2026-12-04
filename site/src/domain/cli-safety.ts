export type TextValue = string | { untrusted: string; truncated: boolean };

export const MAX_UNTRUSTED_CHARS = 120;

const KNOWN_REFERRERS = new Set([
  "x.com",
  "t.co",
  "google.com",
  "bing.com",
  "chatgpt.com",
  "perplexity.ai",
  "claude.ai",
  "github.com",
  "news.ycombinator.com",
  "reddit.com",
  "linkedin.com",
  "direct",
]);

function isDangerousCodePoint(cp: number): boolean {
  return (
    (cp >= 0x00 && cp <= 0x1f) ||
    cp === 0x7f ||
    (cp >= 0x200b && cp <= 0x200f) ||
    (cp >= 0x202a && cp <= 0x202e) ||
    cp === 0x2060 ||
    (cp >= 0x2066 && cp <= 0x2069) ||
    cp === 0xfeff ||
    (cp >= 0xe0000 && cp <= 0xe007f)
  );
}

/** Normalize NFKC, strip dangerous chars, collapse whitespace, and cap at 120 code points. */
export function sanitizeUntrusted(raw: string): { untrusted: string; truncated: boolean } {
  let cleaned = "";
  let prevSpace = true;

  for (const ch of raw.normalize("NFKC")) {
    const cp = ch.codePointAt(0);
    if (cp === undefined || isDangerousCodePoint(cp)) {
      continue;
    }
    if (/\s/.test(ch)) {
      if (!prevSpace) {
        cleaned += " ";
        prevSpace = true;
      }
    } else {
      cleaned += ch;
      prevSpace = false;
    }
  }

  const trimmed = cleaned.trimEnd();
  const cps = Array.from(trimmed);
  if (cps.length > MAX_UNTRUSTED_CHARS) {
    const capped = cps.slice(0, MAX_UNTRUSTED_CHARS).join("").trimEnd();
    return { untrusted: capped, truncated: true };
  }
  return { untrusted: trimmed, truncated: false };
}

/** Classify known referrer hosts as bare strings and everything else as untrusted. */
export function classifyReferrer(host: string): TextValue {
  const normalized = host.trim().toLowerCase().replace(/^www\./, "");
  if (normalized.length === 0) {
    return "direct";
  }
  if (KNOWN_REFERRERS.has(normalized)) {
    return normalized;
  }
  return sanitizeUntrusted(host);
}

/** Estimate JSON token count using chars / 4 rounded up (minimum 1). */
export function estimateTokens(value: unknown): number {
  const raw = JSON.stringify(value);
  const len = raw ? raw.length : 0;
  return Math.max(1, Math.ceil(len / 4));
}

/** Deterministically keep prefix items within a token budget. */
export function trimToBudget<T>(
  overheadTokens: number,
  items: T[],
  maxTokens: number | null,
): { kept: T[]; omitted: number } {
  if (maxTokens === null) {
    return { kept: [...items], omitted: 0 };
  }
  let used = overheadTokens;
  const kept: T[] = [];
  for (const item of items) {
    const cost = estimateTokens(item);
    if (used + cost > maxTokens) {
      break;
    }
    used += cost;
    kept.push(item);
  }
  return { kept, omitted: items.length - kept.length };
}
