# The Ladder Results: Native "What Moved" Digests & Push Health Alerts

---

## Pass 1 — Key Vehicle Traits (Be, Do, Have)

### Problem Statement
Define the key vehicle traits that **Native "What Moved" Digests & Push Health Alerts** must signal (Be, Do, Have) for each player: the User/Consumer (humans and AI agents), the Owner (Mackenzie / MBSI), and the Builder/Maintainer (coding agents).

### Viewpoint/Role
Consumer Psychologist

### Drunk & On Drugs
Fire an email + Slack message every hour regardless of whether anything happened (`"Daily Update: 0 visits today — keep hustling! 🚀"`), calculate deltas against the partial current UTC day (`8:00 AM` today vs. full yesterday = fake `-82% TRAFFIC CRASH` panic every morning!), include raw visitor referrer URLs unfiltered in Slack blocks, and store plaintext Slack webhook URLs inside `GET /api/v1/health` JSON so everyone's transcript leaks them.

### A standard professional
Add a Cloudflare Worker `scheduled()` cron trigger (`0 9 * * *`), evaluate yesterday's completed counts vs. the 14-day median plus `/api/v1/health` status, POST formatted blocks/emails to a configured Slack/Email webhook secret, store delivery timestamps in D1, and expose `kokumi alert test` + a Dashboard delivery log.
- **User (Be / Do / Have):** *Be* peacefully hands-off; *Do* get woken up only on real spikes or outages; *Have* reliable Slack/Email digests and health alerts without running local crons.
- **Owner (Be / Do / Have):** *Be* sticky in users' daily workflows; *Do* turn `digest` live at `$0` infra; *Have* natural habit formation for future benchmark briefings.
- **Builder (Be / Do / Have):** *Be* disciplined; *Do* separate evaluation from HTTP delivery; *Have* cron and webhook unit tests.

*Why couldn't the version below perceive this?* The drunk version confused *frequency* with *value*, triggering partial-day panic alerts and alert blindness until users uninstall or mute the channel.

### A top tier professional
Recognize the **Two Rules of Calm Notification Psychology**: (1) **Silence on ordinary days is a feature, not a bug** (except an optional explicit weekly heartbeat proving the pipeline is alive), and (2) **Every alert must include both Diagnosis and Next Step** (never `"Something broke"` without saying *edge traffic exists while beacon = 0*). Design around **Signal Discipline + Cooldown Dignity**:
- **Human Users (Elena / Priya):**
  - **Be:** A *calm, un-hyped operator* who never babysits dashboards or suffers morning false alarms.
  - **Do:** Receive zero notifications on noisy flat days, crisp single-screen diffs on breakout days (`|delta| >= 20%`, `n >= 5`, completed UTC days only), one-time loud outage wakeups, and a reassuring `"Resolved"` message when beacons recover.
  - **Have:** Native Slack / Discord / Email notifications powered directly by their own Worker, clear anti-spam cooldowns (`24h` outage backoff unless state changes), and actionable links/CLI follow-ups baked inside every alert.
- **Model / Agent Consumers:**
  - **Be:** A *safe, secret-blind automation steward*.
  - **Do:** Preview exact digest/alert evaluations via `--dry-run`, inspect why an alert was suppressed (`BelowNoiseFloor` vs. `InCooldown`), and never touch plaintext webhook secrets.
  - **Have:** Structured `AlertState` / `DigestDecision` JSON enums and clean `--dry-run` validation before turning crons live.
- **Owner (Mackenzie / MBSI):**
  - **Be:** The *trustworthy whisper in builders' workflows*.
  - **Do:** Convert intermittent dashboard visitors into retained weekly winners and make outage detection (`Nov 25` story) self-healing across 100+ sites.
  - **Have:** Pluggable digest formatting ready to carry opt-in cross-site benchmarks (`"Beat 82% of indie blogs"`) cleanly in later monetization tiers.
- **Builder / Maintainer:**
  - **Be:** A *determinism and secret-isolation specialist*.
  - **Do:** Share the exact same `moved` math across CLI and Worker cron, persist cooldown state cleanly in D1, and isolate HTTP/Email providers behind one tiny port.
  - **Have:** Pure `AlertTransition` state machine tests, SSRF/secret guards, and `< 5,000` char modules.

*Why couldn't the version below perceive this?* The standard professional treated notifications as stateless cron triggers, missing cooldown deduplication (`Ok -> Alerting -> Cooldown -> Recovered`), weekly "heartbeat alive" differentiation from quiet daily silence, and secret leakage boundaries.

### Move 37
Turn every pushed digest and health alert into a **Dual-Consumer Handoff Artifact** carrying a **One-Line Prompt for Your Coding Agent**:
- Instead of sending a passive dead-end chart link (`"Views dropped 45%"` or `"Edge > 0, Beacon = 0"`), end every Slack/Email notification with an exact, copy-ready **Agent Triage Prompt / CLI Command** pre-parameterized to the event:
  - *Breakout digest:* ``Run: `kokumi post /pricing --window 7d` or paste into your agent: "Investigate why /pricing jumped 2.6x yesterday from chatgpt.com and tighten above-the-fold CTA."``
  - *Beacon outage alert:* ``Paste into your agent: "Kokumi beacon dropped to 0 while edge traffic stays live — run `kokumi verify` and check visit.js in layout."``
  - *Exit 5 quota warning:* ``Run: `kokumi health --format json` — D1 daily writes reached 84% of free tier; inspect top noisy paths before hard shed at 95%.``
- Pair that with a **Quiet Weekly Proof Pulse** (configurable `quiet_days: silent`, `weekly_heartbeat: on`): even if zero anomalies occurred all week, one calm Friday digest confirms *"Beacon healthy 7/7 days, 0 outages, 14% free-tier D1 used"* — eliminating the nagging human fear *"did my silent alert cron break too?"*

*Why couldn't the version below perceive this?* The top-tier professional still optimized notifications for *passive human reading*, missing both the hidden fear behind "silent when nothing happens" (*is the alert system still alive?*) and the 2026 workflow loop where the human immediately hands Slack/email alerts straight to Claude Code or Codex to act on.

---

## Pass 2 — Implementation Architecture (Data Types, Interface, Error Handling, Guards)

### Problem Statement
How should I implement **Native "What Moved" Digests & Push Health Alerts** (data types, interface, error handling, guards) across `wrangler.example.jsonc`, `schema.sql`, Rust Worker (`src/`), `cli/`, and `dashboard/`?

### Viewpoint/Role
Superintelligent Coding Agent

### Drunk & On Drugs
Put `slack_webhook_url` in plaintext inside `wrangler.jsonc` `"vars"` AND `schema.sql` returned over `GET /api/v1/health`, run `scheduled()` every 5 minutes querying 30 days of raw `views` rows (burning D1 free-tier quotas just checking if an alert should fire!), ignore prompt injection inside Slack payloads (forwarding unescaped visitor `ref` / `path` strings straight into Slack markdown `<https://evil.com|Click here!>`), and retry failed webhooks synchronously inside an unbounded loop.

### A standard professional
1. Add `alert_state` and `alert_deliveries` tables via migration SQL.
2. Wire `#[event(scheduled)]` in `src/lib.rs` (triggered daily / hourly via `[triggers] crons`).
3. Evaluate health (`health.rs` + `limits.rs`) and completed-day `moved` deltas (`|delta| >= 20%`, `n >= 5`) in Rust, check cooldown state in D1, and deliver formatted payloads to `ALERT_WEBHOOK_URL` (Slack / Discord / Email API secret).
4. Expose `GET /api/v1/alerts` (redacted status + recent deliveries), `POST /api/v1/alerts/test` (`write`/`admin` + `--dry-run`), `kokumi alert status|test`, and Dashboard notification badge/history.

*Why couldn't the version below perceive this?* The drunk version leaked credentials, exhausted D1 free-tier reads inside cron ticks, and opened Slack/email markdown-injection vulnerabilities from untrusted `path`/`ref` strings.

### A top tier professional
Design around **an explicit persisted cooldown state machine, pluggable outbound port, zero-secret-leakage invariants, and tiny cron D1 read footprint** (`< 5,000` chars per file):

1. **Additive Migration (`migrations/2026-12-02-alerts.sql`):**
   ```sql
   CREATE TABLE IF NOT EXISTS alert_state (
     rule_key TEXT PRIMARY KEY,          -- 'health:beacon_outage' | 'quota:free_tier' | 'digest:daily' | 'digest:weekly'
     status TEXT NOT NULL CHECK (status IN ('ok', 'alerting', 'cooldown', 'recovered')),
     last_fired_at INTEGER NOT NULL DEFAULT 0,
     cooldown_until INTEGER NOT NULL DEFAULT 0,
     last_fingerprint TEXT NOT NULL DEFAULT ''
   );
   CREATE TABLE IF NOT EXISTS alert_deliveries (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     sent_at INTEGER NOT NULL,
     rule_key TEXT NOT NULL,
     channel TEXT NOT NULL,              -- 'slack' | 'discord' | 'email-webhook' | 'dry-run'
     outcome TEXT NOT NULL,              -- 'sent' | 'suppressed_noise' | 'suppressed_cooldown' | 'failed'
     summary TEXT NOT NULL               -- non-secret status summary (never URL/tokens)
   );
   ```

2. **Explicit State Machine & Discriminated Unions (`src/alerts/state.rs`):**
   ```rust
   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum AlertStatus { Ok, Alerting, Cooldown, Recovered }

   #[derive(Debug, Clone, Serialize, Deserialize)]
   #[serde(tag = "kind", rename_all = "kebab-case")]
   pub enum AlertDecision {
       Fire { next_status: AlertStatus, fingerprint: String, cooldown_secs: u64 },
       FireRecovery { next_status: AlertStatus },
       Suppress { reason: SuppressReason },
   }

   #[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
   #[serde(rename_all = "kebab-case")]
   pub enum SuppressReason { BelowNoiseFloor, ActiveCooldown, IdenticalState, Disabled }

   #[derive(Debug, Clone, PartialEq, Eq)]
   pub enum DeliveryChannel {
       SlackWebhook { url: SecretString },
       DiscordWebhook { url: SecretString },
       EmailWebhook { endpoint: SecretString, api_key: SecretString, to: String },
   }
   ```

3. **Security, Secret & Quota Guards:**
   - **Secret Isolation Guard:** Read `ALERT_WEBHOOK_URL` / `ALERT_EMAIL_KEY` exclusively from `env.secret(...)` (never `vars`, never persisted to D1, `SecretString` zeroes/redacts `Debug`/`Display` like `cli/src/domain/config.rs`).
   - **Webhook SSRF Guard:** Validate configured outbound endpoint strictly starts with `https://` and matches known HTTPS host allowlist (`hooks.slack.com`, `discord.com/api/webhooks`, `api.resend.com`, or explicit `ALERT_ALLOWED_HOST`), rejecting loopback/RFC1918 targets.
   - **Markdown / Email Injection Quarantine:** Escape/strip Slack `<`, `>`, `&`, markdown link syntax `[text](url)`, newlines, and control chars from any `path`, `referrer_host`, or `ref` before embedding inside alerts!
   - **Tiny Cron D1 Budget:** Query pre-aggregated `visits` + `hits` (`day >= day_before(14)`), never raw `views` rows — keeping each cron evaluation `< 500` D1 row reads (virtually zero free-tier impact).
   - **Completed-Day & Noise-Floor Guard:** Never evaluate partial current UTC day in `digest`; suppress unless `|delta| >= 20%` and `n >= 5`.
   - **Write Safety & Graceful Degradation:** `POST /api/v1/alerts/test` supports `?dry_run=1` (builds payload + checks config without HTTP POST or polluting cooldown state); requires `TokenScope::Write`; CLI `kokumi alert test --dry-run` works cleanly; Dashboard checks `/api/v1/alerts` with graceful `404` fallback.

*Why couldn't the version below perceive this?* The standard professional missed Slack/Email markdown injection via untrusted `path`/`ref`, omitted SSRF checks on webhook URLs, risked scanning `views` instead of `visits`, and lacked `Ok -> Alerting -> Cooldown -> Recovered` transition logic.

### Move 37
Make **Notification State + Alert Contracts Self-Checking Without Requiring Always-On Infrastructure**:
- Separate cron cadences via `cron` string dispatch inside `#[event(scheduled)]` (`"0 * * * *"` runs the lightweight `< 50`-row `health` + `Exit 5` quota check; `"0 9 * * *"` runs the completed-UTC-day `moved` digest) using **one shared `crons` list in `wrangler.jsonc`**, costing `$0` on Cloudflare Workers Free Plan.
- Add an **Idempotent Daily Heartbeat Fingerprint (`day:digest`)** so even if Cloudflare replays a scheduled event (Workers guarantee at-least-once delivery!), `last_fingerprint == current_day` guarantees **zero duplicate morning digests** — and expose `channel_health` (`last_failed_at`, `consecutive_failures`) in `/api/v1/health` so if a Slack webhook gets revoked, `kokumi health` immediately surfaces the dead push channel in the terminal and dashboard!

*Why couldn't the version below perceive this?* The top-tier professional assumed Cloudflare Cron Triggers execute strictly once (missing at-least-once replay deduplication via `last_fingerprint`) and forgot the feedback loop if the *notification channel itself* silently breaks (`401`/`404` webhook).
