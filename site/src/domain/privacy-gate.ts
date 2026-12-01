export type GateSample = "beacon" | "edge" | "midnight";

export type GateEvent =
  | { type: "select"; sample: GateSample }
  | { type: "step"; dir: 1 | -1 };

const ORDER: readonly GateSample[] = ["beacon", "edge", "midnight"];

export function reduceGate(cur: GateSample, event: GateEvent): GateSample {
  if (event.type === "select") return event.sample;
  const idx = ORDER.indexOf(cur);
  return ORDER[(idx + event.dir + ORDER.length) % ORDER.length];
}

export interface GateTrace {
  id: GateSample;
  tabLabel: string;
  incomingLabel: string;
  incoming: readonly string[];
  discarded: readonly string[];
  hashExpr: string;
  storedTable: string;
  storedFields: readonly string[];
  footnote: string;
}

const TRACES: Record<GateSample, GateTrace> = {
  beacon: {
    id: "beacon",
    tabLabel: "Beacon view",
    incomingLabel: "Incoming browser hit",
    incoming: ["ip: 203.0.113.42", "ua: Mozilla/5.0 ...", "geo: Victoria, CA", "cookies: none"],
    discarded: ["raw_ip (dropped)", "user_agent (dropped)", "asn / network (dropped)", "cookie_jar (never set)"],
    hashExpr: "SHA-256(salt + 2026-11-30 + ip + ua) -> 7f3a91c0b4e2",
    storedTable: "views + unlinked geo_hits",
    storedFields: [
      'views: { day: "2026-11-30", visitor_key: "7f3a91c0b4e2", path: "/post" }',
      'geo_hits: { day: "2026-11-30", country: "CA", city: "Victoria", n: +1 }',
    ],
    footnote: "geo_hits stores daily city totals with zero path, timestamp, or link to views.",
  },
  edge: {
    id: "edge",
    tabLabel: "Edge bot hit",
    incomingLabel: "Incoming crawler request",
    incoming: ["ip: 132.196.86.1", "ua: OAI-SearchBot/1.0", "path: /post.md", "js: skipped"],
    discarded: ["raw_ip (checked in RAM)", "user_agent (dropped)", "visitor_key (none)", "cookies (none)"],
    hashExpr: "CIDR match(132.196.86.1, openai.json) -> verified-agent",
    storedTable: "edge_counts",
    storedFields: [
      'edge_counts: { day: "2026-11-30", kind: "md_twin", operator: "openai", n: +1 }',
    ],
    footnote: "Verified bots match operator JSON IP lists in RAM, then drop the IP.",
  },
  midnight: {
    id: "midnight",
    tabLabel: "Midnight rotation",
    incomingLabel: "Same browser, next UTC day",
    incoming: ["ip: 203.0.113.42", "ua: Mozilla/5.0 ...", "day: 2026-12-01", "cookies: none"],
    discarded: ["cross-day link (broken)", "prior key 7f3a91c0 (unlinked)", "raw_ip (dropped by default)"],
    hashExpr: "SHA-256(salt + 2026-12-01 + ip + ua) -> 3d19e7b2c805",
    storedTable: "views (new daily partition)",
    storedFields: [
      'views: { day: "2026-12-01", visitor_key: "3d19e7b2c805", country: "CA" }',
    ],
    footnote: "Tomorrow produces a completely unrelated 24-hex key. Cross-day tracking is impossible.",
  },
};

export function gateTrace(sample: GateSample): GateTrace {
  return TRACES[sample];
}

export const GATE_SAMPLES = ORDER;
