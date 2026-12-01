import { checkTimeZone } from "../src/lib/format.ts"
import { SetupError } from "./source.ts"

// The operator's settings, read from Worker vars or the process environment.
export type DashboardVars = {
  KOKUMI_READ_TOKEN?: string
  KOKUMI_ORIGIN?: string
  KOKUMI_SITE?: string
  KOKUMI_TIMEZONE?: string
  KOKUMI_USE_FIXTURE?: string
}

export type DashboardConfig = {
  token: string
  origin: string
  site: string
  timeZone: string
  forceFixture: boolean
}

export function readConfig(vars: DashboardVars): DashboardConfig {
  const token = vars.KOKUMI_READ_TOKEN?.trim() ?? ""
  const origin = vars.KOKUMI_ORIGIN?.trim() ?? ""
  const zone = vars.KOKUMI_TIMEZONE?.trim() || "UTC"
  const timeZone = checkTimeZone(zone)
  if (!timeZone) {
    throw new SetupError(
      `KOKUMI_TIMEZONE is "${zone}", which this runtime does not know. Use an IANA name such as UTC or Etc/GMT+7, or unset it for UTC.`,
    )
  }
  return {
    token,
    origin,
    site: vars.KOKUMI_SITE?.trim() || hostOf(origin) || "Fixture site",
    timeZone,
    forceFixture: vars.KOKUMI_USE_FIXTURE === "1" || token === "",
  }
}

function hostOf(origin: string): string {
  try {
    return origin ? new URL(origin).host.replace(/^www\./, "") : ""
  } catch {
    return ""
  }
}
