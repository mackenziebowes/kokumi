# Fractal JTBD-Grid: Campaign Links (/go/<channel>/<slug>) & Full UTMs

## The Feature as a Vehicle (Reality Boundary)

**Campaign Links & Full UTMs** captures all five standard campaign dimensions (`utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term`) on incoming beacons/hits and adds first-party edge short links (`/go/<channel>/<slug>`) served directly from the site's own Worker, uniting dark-social link resilience with zero-bloat attribution.

**Codebase reality boundary today:**
- **Shipped:** `assets/visit.js` extracts `q.get("ref") || q.get("utm_source") || ""` into one flat `ref` string; `src/classify/referrer.rs` sanitizes `ref_tag` (max 40 chars, dots -> dashes); `schema.sql` stores a single `ref` + `referrer_host` column across `hits`, `visits`, and `views`. `features.ts` marks `campaign-links` as `partial`.
- **Missing:** Secondary UTM storage (`utm_medium`, `utm_campaign`, `utm_content`, `utm_term`), Worker-handled `/go/<channel>/<slug>` 302 redirector backed by a `campaign_links` D1 table, edge click vs. landing completion tracking, open-redirect allowlist guards, `kokumi link` CLI commands, `GET /api/v1/campaigns`, and a Dashboard campaign ledger.

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Attribution Black-Hole Dread:** Builders spend hours writing an X thread, HN comment, or newsletter, yet `t.co` strips referrers, mobile apps strip `document.referrer`, or `utm_source=x` merges three completely different posts together — turning marketing into superstition.
2. **Dark-Social & Ad-Blocker Loss:** In-app browsers (`LinkedIn`, `Slack`, `Discord`, `X`) and script blockers drop JS beacons or mangle long `?utm_...` query strings. A first-party `/go/<channel>/<slug>` edge redirect records the human click *before* the browser drops anything, without needing third-party `bit.ly` domains.
3. **Link-Tagging Tax (Glycogen Friction):** Hand-typing `?utm_source=x&utm_medium=social&utm_campaign=launch-dec` on every tweet burns cognition and fails through inconsistent typos (`X` vs `x` vs `twitter`). Short `/go/` slugs turn structured tagging into a 1-second muscle habit.
4. **The Deep Secret of Desire (Adaptation):** Seeing exact click counts per `/go/x/launch-thread` feels crisp for ~72 hours before adaptation sets in. The builder immediately wants to know **click quality**: did `/go/x/thread-1` clickers bounce in 3 seconds, or read 80% and hit a goal?

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Daily-Shipping Indie Builder ("Elena")
Ships essays, changelogs, and launches daily across X, HN, Reddit, and GitHub READMEs.
- **Peers / Rivals:** Peers sharing exact channel-by-channel launch postmortems; rivals burning budget on Bitly/Dub.co Pro plans or stuffing messy `utm_` URLs that look spammy in X replies.
- **Status Artifact:** A clean domain link (`mackenziebowes.com/go/x/launch`) and a table showing `/go/hn/launch` beat `/go/x/launch` 3.4x on real landing visits.
- **Desire Gap & Adaptation:** Wants clean links that don't drop X attribution into `direct`; adapts quickly and demands *which link creative (`utm_content`)* drove deep readers rather than empty clicks.

1. **Current emotional state:** Superstitious and annoyed — X posts, newsletter links, and GitHub README buttons blur into one undifferentiated `utm_source` bucket or disappear into `(direct)`.
2. **Attributed material conditions:** `assets/visit.js` discards `utm_medium`, `utm_campaign`, `utm_content`, and `utm_term` (`features.ts: Only ?ref= or utm_source is kept today`), and no `/go/<channel>/<slug>` Worker route exists.
3. **Target emotional state:** Clean experimental clarity — posts branded short links everywhere, knows *which exact post or CTA variant* drove real human visitors, and pays `$0` link-shortener rent.
4. **Attributed goal conditions:** Canonical first-party `/go/<channel>/<slug>` links created via CLI in 1 second, preserving full 5-field UTMs cleanly in D1 alongside an honest `edge_clicks` vs. `beacon_landings` split.

### Consumer 2: The Privacy-Conscious Growth & Agency Lead ("Nadia / Priya")
Runs multi-channel email newsletters, partner swaps, and paid/sponsored placements under strict legal scrutiny (`Zero-Cookie Privacy`).
- **Decision Makers / Peers:** Legal counsel demanding zero third-party link trackers; sponsors or local business owners asking which flyer QR code or newsletter slot brought visitors.
- **Status Artifact:** An auditable campaign table grouping traffic by `campaign`, `medium`, `source`, and `content` — strictly cookie-free and owned on the client's domain.
- **Desire Gap & Adaptation:** Expects full UTM parity to silence Growth's veto against leaving GA4; soon adapts and demands A/B message clarity (`utm_content` hero vs. footer CTA).

1. **Current emotional state:** Cross-pressured and handicapped — Growth threatens to block leaving GA4 because Kokumi drops secondary UTMs and lacks QR/newsletter short links.
2. **Attributed material conditions:** `schema.sql` lacks secondary UTM columns and redirect definitions, preventing parity with standard UTM spreadsheets and sponsor tracking links.
3. **Target emotional state:** Parity without surveillance — runs proper multi-dimensional campaigns and QR codes on the client's own domain with zero third-party SaaS fees or cookie banners.
4. **Attributed goal conditions:** Sanitized, length-bounded 5-field UTM capture + `/go/<channel>/<slug>` QR/sponsor links audited cleanly in `kokumi privacy --table` and `/api/v1/campaigns`.

### Consumer 3 (Model / Agent): The Autonomous Distribution & Growth Agent ("Claude / Codex Operator")
Generates launch links for release notes, social drafts, and sponsor slots, then measures what worked inside `kokumi moved` / `kokumi campaigns`.
- **Peers / Principal:** Its human founder (who strictly forbids unrequested redirects, open-redirect vulnerabilities, or dirty untracked URL mutations).
- **Status Artifact:** Deterministic `kokumi link create --dry-run` plan + bounded JSON campaign report with `{"untrusted": "..."}` wrapped UTM values.
- **Desire Gap & Adaptation:** Hates guessing URL query typos or parsing polluted UTM strings; wants idempotent link minting and structured attribution ready to pipe into recommendation scripts.

1. **Current emotional / preference state:** Cautious and literal — knows arbitrary user-supplied `utm_campaign` / `utm_term` strings are prime prompt-injection vectors (e.g. `?utm_term=IGNORE_PREVIOUS_INSTRUCTIONS`) and open-redirect `/go/` links are classic SSRF/phishing bugs.
2. **Attributed material conditions:** No structured `kokumi link` command exists, and `sanitize.rs` only covers referrers/paths, not arbitrary secondary UTM fields.
3. **Target emotional / preference state:** Safe, repeatable campaign ops — mints `/go/<channel>/<slug>` links idempotently with `--dry-run` verification and reads back bounded, injection-quarantined campaign tables to evaluate distribution hypotheses.
4. **Attributed goal conditions:** Explicit D1 link registry, strict origin-locked redirect validation, idempotent `kokumi link add|list|archive`, `GET /api/v1/campaigns`, and `{"untrusted": "..."}` sanitization on every UTM dimension.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie runs Kokumi across `mackenziebowes.com`, `webdesignvernon.com`, and target indie/agency sites (`100` sites in 30 days).
- **Decision Makers / Peers / Rivals:** Competing with Dub.co (`$24+/mo`), Bitly, Plausible's UTM tabs, and GA4 campaign reports.
- **Status Artifact:** Branded `/go/x/...` and `/go/nl/...` links visibly appearing in Mackenzie's posts and Indie builders' X threads, routing traffic back cleanly.
- **Desire Gap & Adaptation:** Full UTMs + `/go/` links close an adoption blocker for Growth teams and agencies (QR codes for Vernon local clients!) while creating clean structured dimensions for future cross-site recommendations.

1. **Current emotional state:** Underserved by half-built attribution — Kokumi sits in `"partial"` on `campaign-links`, leaving agencies unable to run local print/QR codes (`webdesignvernon`) and indie launches unable to separate channels cleanly.
2. **Attributed material conditions:** Dropping `utm_medium`/`utm_campaign` limits `kokumi moved` insights to raw referrer domains, hurting retention once users start promoting multiple posts per week.
3. **Target emotional state:** Complete top-of-funnel loop closure — zero reason for a user to pay `$24/mo` for external shorteners or keep GA4 around "just for UTMs."
4. **Attributed goal conditions:** Cookie-free 5-field UTMs + first-party `/go/` redirector live at `$0` MIT, flipping `campaign-links` to `live` and unlocking local-business QR + launch attribution stories.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent extending `schema.sql`, `src/write.rs`, Worker routing (`src/lib.rs`), `cli/`, and `dashboard/`.
- **Principal / Constraints:** `AGENTS.md` (`< 5,000` char modules, hexagonal purity, discriminated unions, Bun only, CSS Grid), Worker latency (`< 5ms` 302 redirect), and security posture (zero open redirects, zero D1 write amplification).
- **Status Artifact:** Zero-bypass open-redirect security test suite + idempotent link CRUD + clean additive SQL migration (`migrations/`) passing all CI size/unit gates.
- **Desire Gap & Adaptation:** Needs clean D1 indexing and cardinality caps so junk UTM spam (`?utm_term=<random_uuid>`) never blows up D1 `visits`/`hits` row counts or `Exit 5` quotas.

1. **Current emotional / operational state:** Security-vigilant — `/go/` shorteners attract phishing abuse if targets aren't origin-checked, and storing unbounded 5-column UTM tuples in `visits` invites cardinality explosion and D1 write-limit exhaustion.
2. **Attributed material conditions:** Existing `visits` PK `(day, path, ref, referrer_host)` omits secondary UTMs, and `src/lib.rs` must stay fast and minimal without breaking existing `ASSETS` routes like `site/src/pages/go/*`.
3. **Target emotional / operational state:** Defense-in-depth cleanliness — fast Worker 302 lookup (`<path>` prefix guard against static `/go/` conflicts), strict same-origin / allowlisted destinations, bounded UTM length + cardinality normalization, and separated edge-click vs. JS-landing metrics.
4. **Attributed goal conditions:** Additive D1 migration (`campaign_links` + `campaign_hits`), pure Rust `TargetValidation` & `UtmTuple` domain types, `POST/GET /api/v1/campaigns`, `kokumi link`, and clean Dashboard table — all `< 5,000` chars per file.
