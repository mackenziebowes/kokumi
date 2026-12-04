import type { ChoreographyMode } from "./hero-lens";

export type ExplainerThread = "overview" | "launch" | "agent" | "privacy" | "team";
export type ExplainerBeatIndex = 0 | 1 | 2;

export interface ExplainerBeat {
  readonly headline: string;
  readonly body: string;
  readonly nextLabel: string;
  readonly choreography: ChoreographyMode;
}

export interface SteeringChip {
  readonly thread: Exclude<ExplainerThread, "overview">;
  readonly question: string;
}

export interface Phase1State {
  readonly thread: ExplainerThread;
  readonly beat: ExplainerBeatIndex;
}

export type Phase1Event =
  | { type: "next" }
  | { type: "prev" }
  | { type: "steer"; thread: ExplainerThread }
  | { type: "reset" };

export const STEERING_CHIPS: readonly SteeringChip[] = [
  { thread: "launch", question: "Did that post or launch actually move anything?" },
  { thread: "agent", question: "Can my coding agent read live traffic safely?" },
  { thread: "privacy", question: "Can I drop cookie banners without losing clarity?" },
  { thread: "team", question: "How do I track AI search and pitch engineering?" },
];

const BEAT_ZERO: ExplainerBeat = {
  headline: "Know who actually read your site, human or AI.",
  body: "Dark traffic splits cleanly into real human readers and verified AI crawlers. No cookie banners, and one live board shared with your coding agent.",
  nextLabel: "Next: how it stays honest",
  choreography: "split",
};

const THREAD_BEATS: Record<ExplainerThread, readonly [
  readonly [string, string, string, ChoreographyMode?],
  readonly [string, string, string, ChoreographyMode?],
]> = {
  overview: [
    ["Published IP lists filter out 10x scraper noise.",
      "Crawlers verify against published operator IP lists, never spoofed user-agents. Unconfirmed hits stay quarantined.",
      "Next: what you and your agent share"],
    ["One live dataset for your browser and your agent.",
      "Query the self-hosted dashboard or JSON CLI on the same rows. MIT-licensed in your account at $0 SaaS rent.",
      "Find your workflow below",
      "agent"],
  ],
  launch: [
    ["Score every post at Day 1, 7, and 30 vs your median.",
      "Compare finished days to your rolling median, not intraday counts. Share /go/ links that survive previews.",
      "Next: AI reads vs real clicks"],
    ["Separate AI crawls from the clicks they send back.",
      "See verified AI bots ingesting pages alongside human clicks returning from AI citations.",
      "See launch tracking below"],
  ],
  agent: [
    ["Read-only /api/v1/* access and prompt quarantine.",
      "Query live counts via kokumi CLI or /api/v1/* with token budgets and prompt-injection quarantine.",
      "Next: locking down write keys"],
    ["One handover command locks setup keys to 403.",
      "After setup, kokumi handover revokes write access so mutations hit 403 and loud exit guards catch errors.",
      "See the agent workflow below"],
  ],
  privacy: [
    ["Zero cookies, raw IPs dropped, daily UTC salt.",
      "Edge rows store no cookies, user-agents, or IDs. Reader views drop raw IPs and rotate a daily UTC salt.",
      "Next: keeping clarity without opt-ins"],
    ["Measure every reader without consent-banner blind spots.",
      "Skip third-party cookies and banner drop-off while measuring humans, /go/ links, and verified AI crawlers.",
      "Review privacy guarantees below"],
  ],
  team: [
    ["Run /go/ links, scorecards, and AI reports yourself.",
      "Your browser dashboard tracks /go/ links, Day 1/7/30 scorecards, and AI citations live at $0 rent.",
      "Next: what engineering actually owns"],
    ["One install for engineering; no hosted plan exists.",
      "No hosted plan exists yet. Engineering runs one non-blocking install in your account, then hands over the board.",
      "Explore the team setup below"],
  ],
};

const THREADS = new Set<string>(["overview", "launch", "agent", "privacy", "team"]);

export function parseThreadParam(raw: string | null): ExplainerThread {
  return raw !== null && THREADS.has(raw) ? (raw as ExplainerThread) : "overview";
}

export function reducePhase1(state: Phase1State, event: Phase1Event): Phase1State {
  switch (event.type) {
    case "reset": return { thread: "overview", beat: 0 };
    case "steer": return event.thread === "overview" ? { thread: "overview", beat: 0 } : { thread: event.thread, beat: 1 };
    case "next": return { thread: state.thread, beat: state.beat === 0 ? 1 : 2 };
    case "prev": return state.beat === 2 ? { thread: state.thread, beat: 1 } : { thread: "overview", beat: 0 };
    default: throw new Error(`Unhandled event: ${JSON.stringify(event)}`);
  }
}

export function currentBeat(state: Phase1State): ExplainerBeat {
  if (state.beat === 0) return BEAT_ZERO;
  const [headline, body, nextLabel, choreography] = THREAD_BEATS[state.thread][state.beat - 1];
  return { headline, body, nextLabel, choreography: choreography ?? (state.thread === "overview" ? "split" : state.thread) };
}
