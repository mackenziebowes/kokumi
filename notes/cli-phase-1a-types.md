# Kokumi CLI Phase 1A Data Structures

Phase 1A implements the dogfoodable read loop (`kokumi health` and `kokumi moved`) against the live Worker's `/api/v1/counts` and `/api/v1/views` routes (`src/read/counts.rs`, `src/read/views.rs`), with multi-site config, token redaction, and untrusted-string safety built in from day one.

## Config & Token Hygiene
- `SecretToken(String)`: wraps bearer read tokens; `Debug` and `Display` always output `"[REDACTED]"` so tokens never leak into logs, error envelopes, or agent transcripts.
- `SiteEntry`: `{ url: String, token: SecretToken }`.
- `CliConfig`: `{ default_site: Option<String>, sites: BTreeMap<String, SiteEntry> }`. Multi-site map from day one; auto-selects the sole site if `sites.len() == 1` and `default_site` is omitted.
- `ConfigError`: `NotFound { path }`, `InvalidJson(String)`, `MissingSite(String)`, `NoDefaultSite`.

## Confidence Bands & Text Envelopes
- `ConfidenceBand`: open string-literal union (`verified-agent`, `claimed-agent`, `likely-person`, `unknown`, `cited-confirmed`, `cited-likely`, or `Other(String)` for forward-compatible additions).
- `TextValue`: discriminated union serializing as `{"known": "..."}` for known Kokumi paths/domains/agents, or `{"untrusted": "...", "truncated": bool}` for visitor-written strings.
- `sanitize_untrusted(raw)`: strips ASCII control chars, zero-width/invisible chars, bidi overrides/isolates, and Unicode tag characters, collapses whitespace, and caps at 120 Unicode scalar values (`truncated: true` if cut).

## State Machines & Output
- `HealthState`: `Healthy | StaleBeacon | NoBeacons | TruncatedData`. Evaluates `/api/v1/views` freshness against `stale_after_hours`; exits `3` (`HealthAlert`) when no beacons exist or the latest beacon is stale, and surfaces a warning if `truncated: true`.
- `MovedItem`: `{ page, metric, now, median, change_pct, band, meaning, source }` computed from `beacon_by_day` trailing medians with a low-volume floor (`now >= 5 || median >= 5`) and `>= 20%` delta threshold unless `--all` is passed. Omitted items report in `OmittedSummary` with `get: "kokumi moved --since yesterday --all"`.

## Ports
- `ConfigPort`: `load() -> Result<(CliConfig, Vec<String>), ConfigError>` (returns file-permission warnings if group/other bits are set).
- `ApiPort`: `fetch_counts(site, days)` and `fetch_views(site, days)` matching `CountsResponse` and `ViewsResponse`.
