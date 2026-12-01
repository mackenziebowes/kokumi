# P1 Game-UI Docs Marching Orders (`2026-12-01`)

Synthesized from 5 parallel `the-ladder` runs (Viewpoint: **Principal Game UI Designer & Glycogen-Economics Systems Architect**). Docs are diegetic human + AI co-op field instruments rendered in Kokumi's Washi / Basalt / Verdigris / Brass / Vermilion palette.

---

## 1. Unified Architecture & Shared Seams

- **3-Column Responsive Docs Shell (`site/src/layouts/DocsLayout.astro`):**
  - Desktop (`>= 1024px`, `max-w-7xl`): `[Left Causal Questline Rail (248px) | Center Reading Column (max-w-3xl) | Right Scroll-Spy Minimap (224px)]`.
  - Mobile (`< 1024px`): Flush sticky jump bar (`top-14 z-30`) + collapsible track menu at the top of the reading flow.
- **Zero-Hydration `Base.astro` Delegated Event Hub:**
  - Single delegated listener handles `[data-copy-code]` (`idle -> confirmed -> staged` / `failed` + `#copy-live` ARIA announcer), dispatches `kokumi:code-copied` with `data-objective-id` for Feature 2, and handles `[data-copy-anchor]` for `#section` deep-link copying (Feature 5).
- **SSR & Char-Ceiling Invariants:**
  - `quickstart.test.ts` calls `QuickstartPage()` directly, so `QuickstartPage` stays hook-free (React hooks live only inside hydrated child islands).
  - Split `docs-api.ts` (currently 4,928 chars) by moving route tables into `codex-api.ts` so every file stays strictly `< 5,000` chars.

---

## 2. The 5 Feature Marching Orders

### F1 — Pre-Flight Loadout Strip + Delta Agent Briefing
- **Move 37:** Interactive `need` / `have` prerequisite chips recompile the clipboard **Agent Briefing Envelope** in real time with a live tabular token count (`~1.2k tok`), Scope & Guardrails, canonical `.md` + `/llms.txt` URIs, and a machine-checkable **Done Gate** (`kokumi health -> exit 0`).
- **Files (`< 5,000` chars each):**
  - `site/src/domain/doc-loadout.ts` + `doc-loadout.test.ts` (`LoadoutSpec`, `LoadoutSelection`, `BriefingCopyState`, `compileAgentBriefing`, `executeBriefingCopy`)
  - `site/src/ports/briefing-io.ts` + `site/src/adapters/browser-briefing-io.ts` (live `.md` fetch with timeout + offline fallback)
  - `site/src/content/docs-loadouts.ts` + `site/src/components/doc-loadout-strip.tsx` (`client:load`)
  - `doc-page.tsx` & `quickstart-page.tsx` (`hideTwinBar?: boolean`)

### F2 — Causal Questline Rail + Evidence-Staged Quickstart Objectives
- **Move 37:** Separates the ordered 4-step **Causal Questline** (`01 Quickstart -> 02 Self-hosting -> 03 API -> 04 CLI`) from the orthogonal **Codex** (`Data and privacy`). Quickstart objectives follow `pending -> staged (Brass, auto on bound DocCode copy) -> confirmed (Verdigris)` persisted in `kokumi.quest.v1`, plus **`Copy remaining for agent`** serializing only unconfirmed objectives + `.md` twins.
- **Files (`< 5,000` chars each):**
  - `site/src/domain/docs-quest.ts` + `docs-quest.test.ts` (`DocQuestNode`, `ObjectiveStatus`, `reduceQuest`, `progressionFor`, `buildAgentHandoff`)
  - `site/src/ports/quest-storage.ts` + `site/src/adapters/local-quest-storage.ts`
  - `site/src/components/docs-quest-rail.tsx` (`client:load`), `docs-prev-next.tsx`, `quickstart-objectives.tsx` (`client:load`)
  - `site/src/layouts/DocsLayout.astro` + 5 `/docs/*.astro` pages

### F3 — Hit-Confirmation Command Blocks (`DocCode` Upgrade)
- **Move 37:** `DocCodeSpec` models `scope` (`read | mutate | embed`), `placeholders` (`VARS` chips surfaced before copying), and `expectedSignal` (`EXPECT` footer strip) with parity in `.md` twins (`> Scope: ... | Vars: ... | Expect: ...`). Copy transitions `idle -> confirmed (1.6s verdigris flash) -> staged (persistent runbook pip)` with zero React hydration overhead.
- **Files (`< 5,000` chars each):**
  - `site/src/domain/doc-code.ts` + `doc-code.test.ts` (`CommandScope`, `ExpectedSignal`, `DocCodeSpec`, `CopyState`, `docCodeMarkdown`)
  - Edit `site/src/domain/doc-page.ts`, `doc-code.tsx`, `doc-page.tsx`, `quickstart-page.tsx`, `Base.astro`, and `docs-*.ts` content specs.

### F4 — Inspectable Reference Codex (`/docs/cli` & `/docs/api`)
- **Move 37:** Replaces passive tables with a **zero-click, cross-linked co-op recovery graph**: collapsed one-line answer strips (`code/verb | symbol | Next Move`), expandable `Trigger -> Meaning -> Next Move` proof bays, clickable `linksTo` fault chips + `#hash` deep links (`#exit-4`, `#cmd-handover`), and a `Human | Agent` command/directive toggle, serialized identically to `.md` twins.
- **Files (`< 5,000` chars each):**
  - `site/src/domain/reference-codex.ts` + `reference-codex.test.ts` (`CodexEntry` union, `reduceCodex`, `filterCodexEntries`, `codexToMarkdown`)
  - `site/src/content/codex-cli.ts` (split commands/exits if near 5k) + `site/src/content/codex-api.ts`
  - `site/src/components/codex-entry-card.tsx` + `reference-codex.tsx` (`client:load`)
  - Edit `docs-cli.ts`, `docs-api.ts`, `doc-page.tsx`, and hydrate `cli.astro` / `api.astro`.

### F5 — Live Scroll-Spy Minimap + Mobile Jump Bar
- **Move 37:** Build-time **topographical density ticks** (`weight: 1..4` from paragraphs/code/tables), explicit `tracking | jumping` state machine (prevents intersection race on programmatic jumps + locks bottom short sections cleanly), dual-consumer `#` anchors (scroll + copy deep-link URL), and a flush `top-14` `< 1024px` sticky jump bar.
- **Files (`< 5,000` chars each):**
  - `site/src/domain/doc-minimap.ts` + `doc-minimap.test.ts` (`MinimapSection`, `MinimapMode`, `minimapReduce`, `sectionsFromDocSpec`)
  - `site/src/ports/scroll-spy.ts` + `site/src/adapters/scroll-spy-observer.ts`
  - `site/src/components/doc-minimap.tsx` (`client:load`), `doc-shell` merged into `DocsLayout.astro`, `#` anchors in `doc-page.tsx` & `quickstart-page.tsx`.

---

## 3. Execution Waves

1. **Wave 1 — Shell, Hit-Confirmation & Minimap (F3 + `DocsLayout.astro` + F5):**
   Upgrade `DocCode` + `Base.astro` zero-hydration delegation, ship `DocsLayout.astro`, add `#` deep-link anchors, and wire the desktop/mobile Scroll-Spy Minimap across all 5 `/docs/*` pages.
2. **Wave 2 — Co-op Mission Layer (F1 + F2):**
   Add the Pre-Flight Loadout Strip (interactive `need`/`have` delta briefing compiler), Causal Questline left rail, Prev/Next progression, and evidence-staged Quickstart objectives (`pending -> staged -> confirmed`).
3. **Wave 3 — Reference Flight Deck (F4):**
   Replace static `/docs/cli` and `/docs/api` tables with the cross-linked Inspectable Reference Codex + `.md` twin parity.

---

## 4. Verification Gate (Every Wave)
- `bun run --cwd site lint:contrast` (`>= 4.5:1` OKLCH WCAG AA)
- `bun test --cwd site` (all domain state machines, markdown twins, no em dashes, routes)
- `bun run --cwd site build` (all 86 pages + `.md` twins)
- `bun tools/file-size.ts` (`0` files in `site/` over `5,000` chars)
- Zero-Playwright Chromium desktop (`1440px`) + mobile (`375px`) screenshot `self-critic` pass across `/docs/quickstart`, `/docs/cli`, `/docs/api`, `/docs/self-hosting`, and `/docs/data-and-privacy`.
