# The Ladder Results: `/demo` Epistemic Observatory (`2026-12-01`)

### Problem Statement
Skeptical builders, publishers, developers, agencies, and legal reviewers refuse to pay Cloudflare Worker setup glycogen before seeing Kokumi tell the truth on real data. Current `/demo` (`site/src/components/demo-*.tsx`, `site/src/domain/demo-*.ts`, `site/src/content/demo.ts`) breaks Kokumi's own Epistemic Truth Contract, fabricates a CLI command, hides Day 1/7/30 post scorecards, and omits privacy/health proof.

### Viewpoint / Role
Principal Analytics Product Engineer & Information Designer

---

### Tier 1: Drunk & On Drugs
Keep the current `/demo`: show `19,689` unconfirmed browsers as a headline KPI right beside `People`, keep the fake `kokumi report --window 14d --format json` command, count the trailing partial day in medians, leave posts as a flat 14d count, keep `rounded-2xl` / pill starter chrome, and add a marketing "Deploy Now!" popup modal on page load.

---

### Tier 2: Standard Professional (Fix the Broken Vehicle)
*Hidden belief of Tier 1:* Believed a product demo just displays every raw number collected in generic rounded cards, unaware that 10x noise inflation and invented CLI flags actively falsify the product thesis on contact.

1. **Enforce Epistemic Truth Segregation & Sharp Grid Chrome:** Refactor `DemoBasaltConsole` and `DemoBoard` (`0px` corners, CSS Grid, zero Flexbox tab wrap jumps) so headline KPIs show verified signal only (`People` via beacon, `Completed-day Delta vs Median`, `IP-Verified AI`), while quarantining `Unconfirmed browsers (19,689)` and `Claimed AI (25)` into an explicit expandable/bordered secondary Diagnostic Strip with honest explanation.
2. **Completed-Day Math & "What Moved" Strip:** Update `demo-observatory.ts` and `DemoOverviewTab` to treat trailing day `2026-11-30` as partial-in-progress (excluded from baseline median), derive completed-day What Moved cards (`Peak Day vs Median`, `Top Content Path`, `Verified AI Share`), and highlight the Nov 25 beacon dip cleanly without skewing trust.
3. **Real CLI Contract Replacement (`DemoJsonTab`) & `/demo.md` Parity:** Replace the fabricated `kokumi report` command with selectable real CLI subcommands (`kokumi moved --since 7d --budget 2k`, `kokumi agents --cited --since 14d`, `kokumi privacy --format json`, `kokumi health --site main`), include `{"untrusted": "..."}` prompt-injection quarantine fields matching `cli/`, document exit codes (`0/3/5`), and sync `demoMarkdown` (`site/src/content/demo.ts`).

---

### Tier 3: Top Tier Professional (Multi-Persona Decision Workbench)
*Hidden belief of Standard Professional:* Believed fixing headline math and JSON text makes `/demo` persuasive across personas, overlooking that writers need temporal post checkpoints, publishers need operator verification proof, builders want interactive exploration, and legal reviewers audit schemas rather than charts.

4. **Day 1 / Day 7 / Day 30 Post Scorecard Tab:** Extend `demo-fixture.ts` / `demo-observatory.ts` to compute `day1`, `day7`, and `day30` checkpoints from `posts.json` + `beacon_by_day` (`counted` vs `outside`, plus `above` / `at` / `below` vs completed-day median, plus post/product/offer label), showing Elena exact launch momentum and immature-window honesty (`Day 30 outside` rendered cleanly instead of `0`).
5. **Interactive Day / Source / Page Cross-Filtering on Overview:** Let visitors click a bar in the daily chart (or a top page / referrer / UTM row) to isolate that day or slice across Top Pages and Sources in place with a clear reset control and URL query persistence (`?win=7|14&tab=...`).
6. **Verified vs Claimed AI Ledger & `.md` Twin Evidence (`Agents` Tab):** Upgrade `DemoAgentsTab` to partition rows explicitly into `IP-Verified (Published CIDR)` vs `Claimed (UA String Only - e.g. ClaudeBot)` with a per-path breakdown showing which content kinds (`.html` vs `.md`/`/llms.txt`) AI crawlers hit, directly serving Marcus's sponsor alibi.
7. **Privacy & Beacon Health Verification Tab:** Add a dedicated `Privacy & Health` tab surfacing the real `src/privacy.rs` contract (`RAW_IP_OPT_IN=false`, 0 cookies, 24-hex daily UTC SHA-256 key, unlinked `geo_hits`, explicit `[LIVE]` vs `[GAP]` scope notes) alongside a simulated `kokumi health` / `2026-11-25` beacon-dip diagnostic card for Nadia and Priya.

---

### Tier 4: Move 37 (Role Lenses & Visceral Noise Simulator)
*Hidden belief of Top Tier Professional:* Believed `/demo` must stay one fixed tabbed workbench for all five personas, missing that the strongest proof vehicle lets each user feel the counterfactual distortion (`Kokumi Truth` vs `Naive Logs`) and switch directly into the exact artifact language their stakeholder accepts.

8. **Interactive "Naive Server Logs vs Kokumi Truth" Noise Toggle:** Add a single deterministic Basalt switch (`Quarantine Noise [Kokumi]` vs `Include Unconfirmed [Naive Logs]`) that dynamically overlays/injects the real `19,689` `unconfirmed-browser` and `25` `claimed-agent` counts into the totals and scale comparison, making Law #2 (~10x inflation) and sponsor log-spoofing immediately visceral without mutating underlying verified truth labels.
9. **Persona Decision Lenses + Zero-Jargon Client Receipt Mode (`?lens=`):** Add a crisp lens selector (`Operator`, `Publisher`, `Agent`, `Privacy`, `Client Receipt`) that syncs to URL query params, highlights the active persona's highest-signal panels/commands, and in `Client Receipt` renders Priya's plain-language small-business monthly proof card banning internal jargon (`D1`, `beacon`, `edge`, `SHA-256`, `unconfirmed-browser`) with explicit honest markers where conversion joins remain `[GAP]`.

---

### Evidence Worship Audit
Nothing in Tiers 2-4 is blocked on gathering new external evidence or waiting on future backend work:
- Real 14-day edge + beacon telemetry (`counts14.json`) and post metadata (`posts.json`) are already in `dashboard/fixtures/`.
- Day 1/7/30 scorecard semantics are already proven in `dashboard/src/lib/post.ts`.
- Real CLI command names, flags, exit codes, and privacy invariants are already verified in `site/src/content/codex-cli-read.ts` and `src/privacy.rs`.
- Zero new production scrapes or external docs are needed before decomposition or autonomous execution.
