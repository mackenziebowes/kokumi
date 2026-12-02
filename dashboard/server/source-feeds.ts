import { parseCampaigns, UNSUPPORTED_CAMPAIGNS_NOTE, type CampaignsFeed } from "../src/lib/campaigns.ts"
import { parseCitations, UNSUPPORTED_CITATIONS_NOTE, type CitationsFeed } from "../src/lib/citations.ts"
import { loaded, unavailable, type Feed } from "../src/lib/feeds.ts"

export class HttpError extends Error {
  readonly status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function reason(error: unknown): string {
  return error instanceof Error ? error.message : "request failed"
}

export function feed<T>(
  result: PromiseSettledResult<unknown>,
  parse: (value: unknown) => T,
  name: string,
  notes: string[],
): Feed<T> {
  try {
    if (result.status === "rejected") throw result.reason
    return loaded(parse(result.value))
  } catch (error) {
    notes.push(`${name} did not load (${reason(error)}).`)
    return unavailable(reason(error))
  }
}

export function citationsFeed(result: PromiseSettledResult<unknown>, notes: string[]): CitationsFeed {
  if (result.status === "rejected" && result.reason instanceof HttpError && result.reason.status === 404) {
    notes.push(UNSUPPORTED_CITATIONS_NOTE)
    return { state: "unsupported", note: UNSUPPORTED_CITATIONS_NOTE }
  }
  return feed(result, parseCitations, "Citations", notes)
}

export function campaignsFeed(result: PromiseSettledResult<unknown>, notes: string[]): CampaignsFeed {
  if (result.status === "rejected" && result.reason instanceof HttpError && result.reason.status === 404) {
    notes.push(UNSUPPORTED_CAMPAIGNS_NOTE)
    return { status: "unsupported", note: UNSUPPORTED_CAMPAIGNS_NOTE }
  }
  try {
    if (result.status === "rejected") throw result.reason
    return { status: "loaded", data: parseCampaigns(result.value) }
  } catch (error) {
    notes.push(`Campaigns did not load (${reason(error)}).`)
    return { status: "unavailable", reason: reason(error) }
  }
}
