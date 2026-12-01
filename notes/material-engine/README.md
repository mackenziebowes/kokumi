# MBSI Material Engine — Project Brief & Handoff

A standalone, physically grounded **WebGL2 Material Engine** for MBSI flagship web surfaces. Built as an isolated graphics workbench first so each physical material can be prototyped, tuned, and visually critiqued at depth before extracting a shared runtime seam.

- **First consumer:** [Kokumi](https://github.com/mackenziebowes) (analytics marketing site + self-hosted surfaces).
- **Economic thesis:** Build genuinely hard physical-media rendering, fluid simulation, and animation once as clean hexagonal deep modules with discriminated unions—so adding future materials or stamping flagship surfaces into future MBSI products and client sites approaches zero marginal engineering cost.

---

## Folder Index

| File | Purpose |
| :--- | :--- |
| [README.md](./README.md) | Brief, economic thesis, visual benchmarks, and build sequence |
| [GUARDRAILS.md](./GUARDRAILS.md) | Anti-patterns (No Meridian, No Weirdly Specific, No Ossification) and MBSI engineering invariants |
| [washi-spec.md](./washi-spec.md) | Prototype 1 physical & WebGL2 architecture for the 4-layer Washi Plate |
| [future-materials.md](./future-materials.md) | Non-ossifying briefs for Volumetric Murmuration Mist & Brutalist Observatory + shared seam extraction rules |
| [workbench-checklist.md](./workbench-checklist.md) | Day-1 repo bootstrap (`bun` + Vite + WebGL2), file-size & OKLCH contrast gates, and Chromium visual QA loop |

---

## Visual Benchmarks & Material Targets

1. **Washi Plate (Prototype 1):**
   Four physically coupled, animatable layers: kozo paper substrate, wet capillary-bleeding sumi strokes, unified density-field stippling (strokes, areas, gradient fields), and non-bleeding anisotropic metallic brass hairlines.
2. **Volumetric Murmuration Mist (Prototype 2 — benchmark: `https://taktile.com/`):**
   Sweeping long-exposure atmospheric motion mist with subtle chromatic warmth/indigo depth dissolving cleanly into a calm light surface below, allowing crisp UI cards to emerge from the horizon.
3. **Brutalist Observatory (Prototype 3):**
   Genuine architectural concrete mass, true perspective, deep carved shadow, zenith aperture light shaft, and dark still reflecting pool—not flat dark-mode CSS boxes with faint gradients.
4. **Consumer Context (`https://www.getwith.in/agent` & `https://taktile.com/product/insights`):**
   Material surfaces exist to stage high-contrast, legible product proof (e.g., simultaneous light/dark dual-pane stages and scannable inside-page proof beats) without ever degrading text legibility.

---

## Build Sequence (Prototypes Before Extraction)

1. **Bootstrap the isolated workbench** (`workbench-checklist.md`) with live layer toggles, physical parameter sliders, pause/step/replay controls, and frame-time telemetry.
2. **Build Prototype 1: Washi Plate** (`washi-spec.md`) in 4 incremental passes, iterating with `how-is-it-built` and Chromium screenshot `self-critic` after every layer.
3. **Build Prototypes 2 & 3 independently** (`future-materials.md`): Volumetric Murmuration Mist and Brutalist Observatory.
4. **Extract the shared Material Engine seam** (`MaterialHost` port + `MaterialKind` discriminated union) *only after* 2+ real materials are running beautifully—keeping adding future materials a clean copy-paste job.
5. **Integrate back into Kokumi** (and package cleanly for future MBSI projects).
