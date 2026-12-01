# Guardrails, Anti-Patterns & MBSI Invariants

Read this before writing any architecture doc, shader, or TypeScript module in the new repository.

---

## 1. Design & Planning Anti-Patterns (Hard Bans)

### Ban #1: No "Meridian"
- Never use **"The Meridian"** (dividing-engine spine, tick ruler, or "Optical Meridian" terminology/motif) anywhere in code, shaders, CSS, or copy.
- It is an LLM attractor basin / maker's mark that repeats across conversations and was never part of the agreed design direction.

### Ban #2: No "Weirdly Specific" Planning
- **Definition:** Simultaneously over-specifying trivial layout/CSS micro-details (e.g., prescribing exact `1px` viewport margin rail coordinates) while hand-waving genuinely hard engineering (e.g., writing "render a volumetric murmuration shader" in one bullet).
- **Fix:** Spend architectural rigor proportionally on the hard problems—multi-pass FBO lifetimes, capillary PDE stability, flicker-free blue-noise stippling, anisotropic lighting, DPR scaling, and battery/GPU budget—not decorative CSS minutiae.

### Ban #3: No "Ossification" (Do Not Lock Global Schemas Early)
- **Definition:** Inventing a grand unified `WorldSpec` or cross-material config schema *before* building and iterating on real material prototypes.
- **Why it fails:** Building physical-media materials requires multiple prototypes, failed experiments, `how-is-it-built` material discoveries, and visual `self-critic` pivots. Locking data types upfront traps exploration inside the first guess.
- **Fix:** Prototype each material inside its own isolated module (`materials/washi/`, `materials/murmuration/`, `materials/observatory/`). Extract the shared port and discriminated union **only after** 2+ materials run and prove what lifecycle/input contract is genuinely common.

---

## 2. MBSI Engineering & Machine Rules

- **Runtime & Package Manager:** Use **`bun`** exclusively for installs, scripts, tests, and builds. Never `npm`, `yarn`, or `pnpm`.
- **Browser Testing (Strict):** **Never install or use Playwright.** Visual QA and screenshot inspection use system **Chromium** (or Rotunda / built-in browser agent) directly.
- **5,000-Character File Ceiling:** Every product source file and test file must stay strictly **`< 5,000` characters** (enforced via `bun tools/file-size.ts`). Split shaders, simulation passes, domain state machines, and adapters cleanly rather than letting files bloat.
- **Hexagonal Architecture:**
  - `domain/` — pure types, state machines, field/curve math, parameter presets (zero WebGL/DOM imports).
  - `ports/` — minimal interfaces for host lifecycle, time/pointer/scroll inputs, and surfaces.
  - `adapters/` — WebGL2 FBO pipelines, GLSL shader programs, canvas mounts, reduced-motion fallbacks.
- **Explicit State Machines & Discriminated Unions:**
  - Model simulation lifecycle (`idle | wetting | drying | sleeping | error`) and playback state as explicit state machines testable in `bun test`.
  - When materials are unified later, expose a discriminated union (`MaterialKind`) so new materials can be added by copy-pasting a self-contained folder without rewriting callers.

---

## 3. Typography, Copy & Contrast Rules (For Workbench & Downstream UI)

- **Typography:** `Sora` geometric sans-serif for display headings (`letter-spacing: -0.025em`), paired with `Geist` body and tabular monospace telemetry (`lining-nums tabular-nums`). Never serif titles.
- **Zero Eyebrows:** No throat-clearing uppercase kickers above headings. Start directly in the action.
- **Zero Em Dashes in Product Copy:** Avoid `—`, `&mdash;`, `&#8212;` in site/UI copy (enforced by copy tests in Kokumi).
- **WCAG 2.1 AA Contrast Lint:** Any text, badge, or UI overlay rendered atop a material surface must pass `>= 4.5:1` OKLCH contrast (`lint:contrast`) and explicitly isolate surface polarity (`data-surface`). Materials exist to frame legible typography and proof—never muddy contrast behind text.
