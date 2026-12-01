# Kokumi Beta Usability Goals (2026-12-01)

## Context
Practical usability polish to make Kokumi's inside pages and docs crisp, honest, and readable for a beta release—decoupled from and landing ahead of the standalone Material Engine work.

---

## P0 — Beta Blockers (In Progress via Subagent)

1. **Remove leaked internal JTBD scaffolding on stub pages** (`site/src/components/page-main.astro`):
   - Replace the empty `Job` `<dl>` (`Current feeling / What they blame / Goal feeling / What they credit`) with an honest Washi Beta Status Card showing the feature's `statusNote` (when `route.feature` exists) or a clear beta note, plus direct links to `/demo`, `/roadmap`, and GitHub.
2. **Eliminate dead-end unconnected forms** (`site/src/components/page-main.astro`, `site/src/components/shell-form.tsx`):
   - Remove the dead-end `notifyForm` `ShellForm` from stub pages.
   - Keep `formTransition` intact on `/contact` and `/waitlist`, and display a helpful fallback link to GitHub when no backend sender is connected yet.
3. **Eliminate triple bottom-navigation piles**:
   - Ensure `RouteLists` ("In this section") never appears *below* `CtaBand` on `page-main.astro`, `product.astro`, `pricing.astro`, `docs/*.astro`, `features/*.astro`, and `vs/*.astro`—keeping `CtaBand` as the sole closing action block.

---

## P1 — Docs Usability Overhaul (Next — Decomposing Together)

- **3-column Docs Shell (`max-w-6xl`):**
  - Left sticky docs sidebar covering all 5 core docs (`Quickstart`, `Self-hosting`, `CLI`, `API`, `Data and privacy`), collapsing cleanly on mobile.
  - Center readable prose (`max-w-[68ch]`) with stronger heading hierarchy (`H1` → `H2` top borders → `H3`), clickable `#` section anchors, and callout boxes for prerequisites/warnings.
  - Right sticky "On this page" TOC auto-derived from `spec.sections`.
- **Guided Quickstart & Doc Flow:**
  - Numbered step markers (`1`–`4`) and a top "Prerequisites / Time" bar on `/docs/quickstart`.
  - `← Previous / Next →` doc cards at the bottom of every doc page.

---

## P2 — Inside Product, Pricing, Comparison & Feature Scannability (Later)

- Shared inside-page header band (`max-w-5xl`) with breadcrumb, `Sora` `H1`, status badge, concise lead, and top primary action.
- `/product`: 2–3 column feature grids per group + framed architecture diagram.
- `/pricing`: side-by-side 2-column plan cards (`Self-host · $0 · Live` vs `Hosted · Planned`).
- `/vs/*`: top "Stay on X if / Switch to Kokumi if" decision box + inline verdict chips in the comparison table.
- `/features/*`: compact Key Facts / Proof strip near top, section dividers, styled `<details>` FAQs with chevrons.

---

## Guardrails

- `bun` only (never `npm`, `yarn`, or `pnpm`).
- Strictly **no Playwright** (use Chromium or Rotunda directly).
- Every product source and test file `< 5,000` characters (`bun tools/file-size.ts`).
- Zero em dashes (`—`, `&mdash;`, `&#8212;`) in `site/src/`.
- Zero eyebrows in UI copy; `Sora` headings + `Geist` body + tabular monospace telemetry.
- Keep `bun run --cwd site lint:contrast`, `bun test --cwd site`, and `bun run --cwd site build` green.
