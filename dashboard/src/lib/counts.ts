// Wire shape of the collector's /api/v1/counts (src/read/counts.rs).
export type EdgeRow = {
  path: string
  kind: string
  ref: string
  referrer_host: string
  audience: string
  operator: string
  product: string
  n: number
}

export type BeaconRow = {
  path: string
  ref: string
  referrer_host: string
  n: number
}

export type BeaconDayRow = BeaconRow & { day: string }

export type Counts = {
  from?: string
  note?: string
  edge: EdgeRow[]
  beacon: BeaconRow[]
  beacon_by_day: BeaconDayRow[]
}
