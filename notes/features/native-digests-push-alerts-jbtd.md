# Fractal JTBD-Grid: Native "What Moved" Digests & Push Health Alerts

## The Feature as a Vehicle (Reality Boundary)

**Native "What Moved" Digests & Push Health Alerts** runs exception-first completed-day delta checks and beacon/quota health alarms natively inside the site's Cloudflare Worker (`scheduled()` Cron Trigger), pushing concise alerts to Email, Slack, or Discord only when something materially moved or broke.

**Codebase reality boundary today:**
- **Shipped:** `kokumi moved` completed-day median comparison logic in `cli/src/domain/moved.rs`, `/api/v1/health` canary classifier + D1 free-tier `limits.rs` quota guards (`Exit 5`), and `cli/src/domain/digest.rs` which only prints copyable `crontab` / `systemd` lines requiring an always-on user laptop or VPS.
- **Missing:** Native Worker `#[event(scheduled)]` cron execution in `src/lib.rs`, Worker-side completed-day `moved` evaluation, D1 cooldown/dedup `alert_state` (`Ok -> Alerting -> Cooldown -> Recovered`), webhook/email delivery adapters (Slack / Discord / Email API via Worker Secrets), SSRF-safe webhook validation, `kokumi alert` / `kokumi digest` test & config commands, and Dashboard alert history/status indicators (`features.ts` marks `digest` as `planned`).

---

## Behavioural Microeconomics (Glycogen, Cognition & Desire)

Swapping **money -> glycogen** and **consumption -> cognition & action**:
1. **Zero-Attention Equilibrium & Dashboard Guilt:** Checking dashboards daily wastes glycogen and stops within two weeks once traffic settles. An owner wants permission *not* to check analytics unless something actually changed (`|delta| >= 20%`, `n >= 5`) or broke (beacon outage like Nov 25).
2. **Broken-Cron Blindness (Why Local `crontab` Fails):** Copy-pasted local cron commands silently die whenever a laptop sleeps, SSH keys rotate, or a user reinstalls macOS. True reliability lives on the same serverless edge Worker already serving the site.
3. **Alert-Fatigue Asymmetry:** A noisy `"Traffic changed +4% (from 5 to 6)!"` message trains users to mute the channel within 48 hours. Even worse, an un-throttled health webhook firing every hour during an outage feels like hostile spam. Silence during normal days + recovery notices are essential.
4. **The Deep Secret of Desire (Adaptation):** Catching a broken script in 1 hour instead of 6 days feels magical at first; once safety is taken for granted, adaptation shifts desire toward **causal clarity** ("*why* did traffic spike yesterday — which essay and which referrer?").

---

## 1a. User & Consumer JTBD-Grids (Humans & Models)

### Consumer 1: The Daily-Shipping Indie Builder ("Elena")
Ships essays and micro-products; rarely opens analytics tabs during heads-down build sprints.
- **Peers / Rivals:** Peers running complex Plausible + UptimeRobot + Zapier glue stacks; rivals refreshing real-time vanity counters every hour.
- **Status Artifact:** A calm single Slack/email message: `"Yesterday /writing/agent-evals hit 2.4x your 14d median (184 views, top referrer news.ycombinator.com)."`
- **Desire Gap & Adaptation:** Wants peace of mind to ignore dashboards; next expects the digest to drop the exact action clue (which post, which link, whether AI crawlers led the spike).

1. **Current emotional state:** Distracted or guilt-ridden — either obsessively checking tabs for dopamine or forgetting analytics until a week-long traffic spike already cooled off.
2. **Attributed material conditions:** `kokumi digest on` (`cli/src/domain/digest.rs`) only renders local cron strings that break when her laptop sleeps; `features.ts` discloses `"Only an outside routine today, not in Kokumi."`
3. **Target emotional state:** Protected focus — works heads-down knowing Kokumi taps her shoulder only when a post breaks out or a beacon drops.
4. **Attributed goal conditions:** Serverless edge-scheduled digests running at `$0` inside her own Worker, filtering completed UTC days through `|delta| >= 20%` and `n >= 5` floors, sending quiet zero-spam Slack/Email notes.

### Consumer 2: The Small-Business Web Builder ("Priya")
Maintains 5–15 local business sites (`webdesignvernon`) after launches; terrified of silent post-deploy script regressions (`Nov 25` outage pattern).
- **Decision Makers / Clients:** Local owners who assume the site "stopped working" if an unnoticed theme edit strips `<script src="/visit.js">` for two weeks.
- **Status Artifact:** Instant outage wake-up (`"ALERT: edge traffic normal (112), JS beacon views dropped to 0 on yoursite.com"`) followed by a crisp `"RESOLVED"` confirmation once fixed.
- **Desire Gap & Adaptation:** Wants outage alarms first; once confident outages never linger, wants an effortless monthly client digest summary she can forward or review.

1. **Current emotional state:** Quietly anxious after deploys — fears CMS updates or caching plugins stripping `/visit.js` unnoticed while client retainers sit on autopilot.
2. **Attributed material conditions:** `/api/v1/health` and `limits.rs` (`Exit 5`) detect beacon drops and quota pressure, yet remain poll-only (`kokumi-jbtd-grid.md` Persona 3/4 `[GAP: push]`).
3. **Target emotional state:** Proactive dependability — learns within hours when a client site drops its beacon or nears D1 limits, and fixes it before the client ever notices.
4. **Attributed goal conditions:** Edge push alerts with explicit `Ok -> Alerting -> Cooldown -> Recovered` state transitions so outages fire once loudly, stay quiet during fixes, and confirm recovery automatically.

### Consumer 3 (Model / Agent): The Autonomous Ops & Growth Agent ("Claude / Codex Operator")
Invoked by a human or webhook/scheduler, or queried during standups (`kokumi health`, `kokumi digest status`).
- **Peers / Principal:** Human operator who bans agents that leak webhook secrets into git/logs or spam external Slack channels during tests.
- **Status Artifact:** Idempotent `--dry-run` alert preview showing exact evaluated payload, current cooldown state, and redacted secret status (`webhook: configured (redacted)`).
- **Desire Gap & Adaptation:** Prefers structured cooldown state + payload previews over blindly firing external HTTP webhooks.

1. **Current emotional / preference state:** Risk-averse around external side effects — hates triggering live Slack/email notifications without `--dry-run` proof and never wants raw webhook URLs returned in `/api/v1/*` JSON or CLI logs.
2. **Attributed material conditions:** No Worker cron pipeline, delivery audit state, or `kokumi alert test --dry-run` contract exists yet.
3. **Target emotional / preference state:** Auditable control — inspects alert cooldown history, verifies alert thresholds and delivery formatting in `--dry-run`, and lets the Worker handle scheduled pushes cleanly without polling loops.
4. **Attributed goal conditions:** Secret-isolated Worker configuration (`ALERT_WEBHOOK_URL` in Cloudflare secrets, never D1/CLI), SSRF-checked HTTPS targets, explicit `AlertState` machine persisted in D1, and `kokumi alert test --dry-run`.

---

## 1b. Owner JTBD-Grid (Mackenzie / MBSI)

Mackenzie builds Kokumi around "zero-attention equilibrium" (`kokumi-jbtd-grid.md`) and uses briefings as a natural bridge to paid benchmarks (`kokumi-monetization.html`).
- **Decision Makers / Rivals:** Competing with Plausible Email Reports and Uptime/Slack SaaS notifications.
- **Status Artifact:** Real user tweets posting clean Kokumi Slack breakout alerts (`"Kokumi just woke me up: /pricing hit 2.8x median"`), turning digests into organic social proof.
- **Desire Gap & Adaptation:** Exception-only local digests make the MIT product sticky without nagging logins, building the exact user habit for paid cross-site benchmarked briefings later.

1. **Current emotional state:** Aware of a core retention leak — self-hosters who stop checking their dashboard drift away unless Kokumi reaches out when something genuinely matters.
2. **Attributed material conditions:** Local cron scripts have near-zero adoption among non-ops builders, and `health` stays invisible until an agent polls it.
3. **Target emotional state:** Ambient product stickiness — Kokumi lives quietly inside the channels builders already read (Slack/Discord/Email) at `$0` SaaS cost.
4. **Attributed goal conditions:** Native edge cron alerts shipped in MIT core with zero-spam cooldowns and a clean interface seam ready to enrich with optional cross-site benchmark percentiles later.

---

## 1c. Builder & Maintainer JTBD-Grid (Coding Agent)

The agent adding `#[event(scheduled)]` in `src/lib.rs`, alert state machine + delivery ports, `wrangler` cron docs, and CLI/Dashboard controls.
- **Principal / Constraints:** `AGENTS.md` (`< 5,000` chars/file, hexagonal ports/adapters, explicit state machines, discriminated unions), zero webhook credential leaks, D1 free-tier safety.
- **Status Artifact:** Pure state-machine unit tests proving `Ok -> Alerting -> Cooldown -> Recovered` transitions, noise-floor suppression (`n < 5`), and webhook secret redaction.
- **Desire Gap & Adaptation:** Needs clean port/adapter separation so Slack, Discord, and Email share one pure message formatter without duplicating diff logic.

1. **Current emotional / operational state:** Cautious about infinite alert loops, cron D1 cost spikes, and secret leakage — a buggy Worker cron firing every 15 minutes can burn free subrequests or spam users endlessly.
2. **Attributed material conditions:** `wrangler.example.jsonc` lacks `[triggers] crons`, `src/` currently only handles `fetch()`, and `schema.sql` lacks `alert_state` / `alert_deliveries` persistence.
3. **Target emotional / operational state:** Clean hexagonal boundaries — pure Rust alert/digest evaluator, explicit `AlertLifecycle` state machine in D1, single HTTP webhook/email port, and strict secret isolation (`env.secret("ALERT_WEBHOOK_URL")`).
4. **Attributed goal conditions:** Pure evaluator tested offline, additive D1 tables (`alert_state`, `alert_deliveries`), `scheduled()` entrypoint wired under `< 5,000` chars/file, and `kokumi alert test --dry-run` + Dashboard history view.
