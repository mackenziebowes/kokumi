# Elevated Visuals Overview — Kokumi & Reusable MBSI Material Engine

## Purpose
Capture the broader visual-elevation direction for Kokumi and reusable MBSI studio infrastructure, together with the design and planning guardrails established during review. This document preserves the destination without prematurely ossifying schemas before real material prototypes are built.

---

## Visual Benchmarks & Material Targets

1. **Atmospheric Murmuration Mist (`https://taktile.com/`):**
   - Sweeping long-exposure atmospheric motion that dissolves cleanly into the light surface below, sliced by full-bleed hairline rules, with sharp typographic cards emerging out of the mist.
2. **Inside-Page Level of Detail (`https://taktile.com/product/insights`):**
   - Target LoD and readability for inside product and feature pages: display hero with soft perspective-tilted product wash behind it, scannable 2-column proof beats (`[01]`–`[03]`) pairing hairline-divided short copy with large framed UI/telemetry proof, and dark related-architecture bento grids with isometric wireframes rather than narrow prose stacks.
3. **Simultaneous Dual-Lens Stage (`https://www.getwith.in/agent`):**
   - Light and dark product panes running side-by-side on an atmospheric backdrop with replayable state-machine transitions (`Mode Switch` + `Replay`), rather than hiding half the story behind a toggle.
4. **Brutalist Observatory:**
   - Genuine architectural concrete mass, depth, perspective, shadow, and aperture light — never flat dark-mode CSS boxes with faint gradients.
5. **Washi Plate (4 physically modeled & animated layers):**
   - **Layer 1 — Kozo paper substrate:** Tactile fiber field, height variations, porosity, and subtle raking light.
   - **Layer 2 — Wet bleeding sumi brush strokes:** Anisotropic capillary bleed into paper fibers with granulation and dark *nijimi* evaporation edges.
   - **Layer 3 — Stippling:** Strokes, areas, and animated gradient fields driven cleanly without frame-to-frame dot popping.
   - **Layer 4 — Non-bleeding metallic brass hairlines:** Sharp hydrophobic ruling-pen lines with subtle anisotropic specular glint.

---

## Hard Guardrails & Anti-Patterns to Avoid

1. **No "Meridian":**
   - Never use the Meridian motif, terminology, or dividing-engine spine/tick metaphor anywhere (LLM attractor basin / maker's mark; strip it completely during redesigns).
2. **No "Weirdly Specific" planning:**
   - Never over-specify trivial CSS micro-details (e.g., exact pixel margin rails) while hand-waving hard graphics/shader engineering. Scope the physics and architecture rigorously where the real difficulty lives.
3. **No "Ossification":**
   - Do **not** lock in a global `WorldSpec` or unified cross-material schema before prototyping real materials.
   - Build isolated material prototypes first, iterate with `how-is-it-built` and `self-critic`, and extract only the genuinely shared deep-module seam (`discriminated union` so future materials are copy-pasteable) after 2+ real materials work.
4. **Repo & Engineering Invariants:**
   - `bun` only (never `npm`, `yarn`, or `pnpm`).
   - Strictly **no Playwright** — agents use Chromium or Rotunda directly for visual inspection.
   - Every product source and test file strictly `< 5,000` characters (`bun tools/file-size.ts`).
   - Hexagonal deep modules (`domain/`, `ports/`, `adapters/`) + explicit state machines + discriminated unions.
   - `Sora` sans-serif display headings + `Geist` body + tabular monospace telemetry (`lining-nums tabular-nums`).
   - Zero eyebrows in UI copy; zero em dashes in `site/src/`.
   - Pass the OKLCH WCAG 2.1 AA contrast & surface-isolation lint (`bun run --cwd site lint:contrast`).

---

## Strategic Sequence

1. **Material Engine — Prototype 1: Washi Plate**
   - Isolated workbench first: Kozo paper field, wet capillary ink bleed, unified density-field blue-noise stippling, and non-bleeding anisotropic brass hairlines.
2. **Material Engine — Prototypes 2 & 3:**
   - Independent deep modules for **Volumetric Murmuration Mist** and **Brutalist Observatory**.
3. **Extract Reusable MBSI Material Engine Seam:**
   - Only after prototypes prove what is genuinely shared across materials, define the clean port and discriminated union so adding future materials is a copy-paste job.
4. **Homepage & Inside-Page LoD Rollout:**
   - Apply the validated materials alongside the simultaneous `getwith.in/agent`-style dual-lens stage and `taktile.com/product/insights`-level inside-page architecture.
