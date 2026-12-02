# Fractal JTBD-Grid: Public Read-Only Share Links / Zero-Jargon Client Receipt

## The Feature as a Vehicle (Reality Boundary)

**Public Read-Only Share Links / Zero-Jargon Client Receipt** creates revocable, strictly scoped share links (`PublicBoard` for indie builders/sponsors and `ClientReceipt` for non-technical local clients) without ever exposing the site's `read`/`write`/`admin` bearer tokens or raw operational telemetry.

**Codebase reality boundary today:**
- **Shipped:** `src/auth/policy.rs` implements `TokenScope { Read, Write, Admin }` hashed into `api_tokens` with `api_audit_log`, while `dashboard/` renders operator views behind `KOKUMI_READ_TOKEN`. `notes/kokumi-jbtd-grid.md` defines the `Client Share Receipt` constitution banning dev jargon (`D1`, `beacon`, `edge`, `SHA-256`, `unconfirmed-browser`).
- **Missing:** No `share` scope or `share_links` table exists (`TokenScope::Read` still grants full access to raw `/api/v1/views`, `/api/v1/hits`, and ops health); no `/api/share/<token>` public summary endpoint; no dedicated `ClientReceipt` view banning dev jargon; no `kokumi share create|list|revoke` CLI commands; `features-plug.ts` marks `share-links` as `planned`.

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Cognitive-Dread Tax on Clients (Fear & Jargon):** Handing a local wedding photographer or sponsor an operator dashboard screaming `"Unconfirmed Browser: 19,689 · Beacon-Human: 2,062 · D1 Reads: 42%"` inflicts immediate confusion and fear ("is my site broken or being hacked?"). Plain human language preserves authority without needing an explanatory phone call (`meat-proxy` trap).
2. **Credential Blast-Radius Fear:** Dropping `KOKUMI_READ_TOKEN` into an email, URL parameter, or sponsor sheet leaks full access to raw `/api/v1/views`, referrer paths, and operational alerts. Users refuse to share URLs unless permissions are cryptographically narrowed and revocable in one click.
3. **Fiduciary Alibi & Status Mint:** Indie builders want a clean live URL to drop into X/HN posts or sponsor decks (`"see my real 14-day traffic"`). Agency owners want a monthly URL clients actually open once without password fatigue.
4. **The Deep Secret of Desire (Adaptation):** Watching a client nod at a clean share link eliminates retainer tension once; quickly the agency owner adapts and wants **branding/continuity** (calm seasonal YoY framing: *"this October vs. last October"* instead of scary off-season drops) and proof that link reloads won't drain D1 free quotas.

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Small-Business Client ("Bookkeeper / Wedding Photographer")
Owns a seasonal local business (`webdesignvernon` client gap); pays for a website to win inquiries, hates logins and tech jargon.
- **Decision Makers / Peers:** Business partner or spouse reviewing marketing spend; rival agencies sending 14-page jargon PDFs nobody reads.
- **Status Artifact:** A zero-login mobile-clean link showing `"412 real visitors · 11 inquiry forms submitted · Top sources: Google Search (6), Instagram (3)"`.
- **Desire Gap & Adaptation:** Wants instant reassurance the website pays for itself; during off-season winter months adapts into worrying *"why did visits dip?"* unless seasonal framing gives calm context.

1. **Current emotional state:** Skeptical and intimidated — avoids logging into dashboards and feels foolish staring at "sessions", "bounce rates", or "unconfirmed browsers."
2. **Attributed material conditions:** Kokumi has only an operator `dashboard/` behind a `read` bearer token (`features-plug.ts: Needs a separate read-only share token`), leaving the web builder stuck forwarding screenshots manually.
3. **Target emotional state:** Quiet confidence — opens one clean URL on their phone, immediately sees real visitors + inquiries + top sources in plain English, and trusts their site is working.
4. **Attributed goal conditions:** A passwordless, no-index `ClientReceipt` share URL with strict dev-jargon bans (`0` mentions of `D1`, `beacon`, `edge`, `SHA-256`, `unconfirmed-browser`) and clean mobile layout.

### Consumer 2: The Small-Business Web Builder & Indie Publisher ("Priya & Marcus")
Priya manages 5–15 local client sites; Marcus shares live traffic/AI citation proof with ad sponsors or peers on X.
- **Decision Makers / Rivals:** Clients questioning retainers; ad sponsors demanding independent proof beyond static screenshots (which skeptics think are edited in DevTools).
- **Status Artifact:** A verifiable `https://.../s/<slug>` link scoped solely to aggregated sponsor/client cards with an expiry date (`expires_at: 30d`).
- **Desire Gap & Adaptation:** Wants zero-friction sharing without exposing admin/raw endpoints; soon wants preset control (`ClientReceipt` vs. `PublicBoard`) and one-command link revocation.

1. **Current emotional state:** Trapped as a **meat-proxy** — copying numbers into emails every month or leaking full `read` credentials if trying to automate access.
2. **Attributed material conditions:** `TokenScope::Read` exposes `/api/v1/views`, `/api/v1/hits`, `/api/v1/privacy`, and operational errors; sharing it publicly leaks sensitive view-level rows and violates least privilege.
3. **Target emotional state:** Effortless authority — runs one command (`kokumi share create --preset client-receipt --days 30`) and drops a safe, live link in an invoice or sponsor deck.
4. **Attributed goal conditions:** Preset-locked share links backed by SHA-256 hashed tokens in D1, fixed allowlisted summary routes only, cache/rate limits protecting D1 quotas, and instant `kokumi share revoke`.

### Consumer 3 (Model / Agent): The Autonomous Client-Ops & Reporting Agent ("Claude / Codex Operator")
Generates monthly client summary links, verifies banned jargon is absent, and revokes stale sponsor links.
- **Peers / Principal:** Agency founder (who strictly penalizes leaking high-privilege `read` tokens or exposing jargon to clients).
- **Status Artifact:** `--dry-run` share creation plan + automated lexicon verification passing zero-jargon assertions.
- **Desire Gap & Adaptation:** Prefers explicit preset enums (`ClientReceipt` vs. `PublicBoard`) over ad-hoc UI toggles so the agent cannot accidentally render `Claimed-AI` warnings inside a client receipt.

1. **Current emotional / preference state:** Strictly cautious around privilege boundaries — refuses to embed `KOKUMI_READ_TOKEN` into client HTML/URLs and refuses guessing what metrics a local business owner can parse without confusion.
2. **Attributed material conditions:** No `share_links` registry, preset schema, or client-safe projection exists; agents have to warn the user manually that sharing isn't built yet.
3. **Target emotional / preference state:** Crisp least-privilege automation — mints narrow preset-bound share tokens idempotently with `--dry-run`, verifies zero leaked scopes, and schedules clean expirations.
4. **Attributed goal conditions:** Explicit `SharePreset` discriminated union (`ClientReceipt | PublicBoard`), immutable token-to-preset binding, `--dry-run` CLI parity, and automated banned-vocabulary CI tests.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie *is* the agency persona via `webdesignvernon.com` (wedding photographer gap) and monetizes agency deliverables directly (`notes/kokumi-monetization.html` Section 3.4: paid agency boards/share links per client site).
- **Decision Makers / Rivals:** Competing with Plausible shared links (`$9-$19+/mo`), Fathom password shares, and Umami public links.
- **Status Artifact:** Public Kokumi share boards appearing in builders' "Build in Public" posts on X and Vernon client emails — zero-CAC backlinks + living proof of Kokumi's taste.
- **Desire Gap & Adaptation:** MIT single-site share links solve Mackenzie's own agency gap immediately and build the exact client UI trust layer later extended into white-label multi-client paid agency boards.

1. **Current emotional state:** Felt firsthand gap — built Kokumi to stop acting as a meat-proxy for a seasonal wedding-photographer client, yet still lacks a client-safe share URL to hand him directly.
2. **Attributed material conditions:** `share-links` sits `planned` in `features-plug.ts`; builders can inspect the board, while clients remain locked out without custom scripting.
3. **Target emotional state:** Complete agency loop — deploy once at `$0`, hand the photographer a calm client receipt URL, and turn every shared link into organic proof of Kokumi's craft.
4. **Attributed goal conditions:** Open-source MIT single-site share links (`ClientReceipt` + `PublicBoard`) cleanly decoupled via `SharePreset` so future paid white-label custom domains/agency rollups snap on without rewrites.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent implementing `share_links` D1 table + auth gate in `src/`, `/api/share/summary` read boundary, CLI `kokumi share`, and Dashboard client-receipt view.
- **Principal / Constraints:** `AGENTS.md` (`< 5,000` chars/file, hexagonal purity, discriminated unions, explicit state machines, CSS Grid, zero eyebrows), strict security + D1 public-DoS protection.
- **Status Artifact:** Security test suite proving share tokens get `403 Forbidden` on `/api/v1/views`, `/api/v1/hits`, `/api/v1/privacy`, and all `/api/v1/*` write routes, plus vocabulary linter proving zero banned terms in `ClientReceipt`.
- **Desire Gap & Adaptation:** Public URLs can be hit by viral traffic or scrapers — must cache aggressively in Worker Cache API / headers so 5,000 viral X clicks on a share link consume ~1 D1 read instead of blowing the free tier!

1. **Current emotional / operational state:** Security- and DoS-paranoid — exposing any Worker endpoint by URL token invites viral reload floods against D1 and token-scope escalation probes.
2. **Attributed material conditions:** `src/auth/policy.rs` treats `Read` as all-or-nothing across `src/read.rs`, and `dashboard/` assumes full operator `Board` payloads everywhere.
3. **Target emotional / operational state:** Air-tight capability isolation + edge caching — dedicated `GET /api/share/v1/report` endpoint returning a minimal pre-projected payload, backed by SHA-256 `share_links` lookup + Worker Cache API TTL (`60s–300s`).
4. **Attributed goal conditions:** Explicit `ShareLinkState` (`Active | Expired | Revoked`), strict route allowlist impossible to escalate into `/api/v1/*`, CSS Grid `ClientReceipt` UI with zero jargon, all files `< 5,000` chars.
