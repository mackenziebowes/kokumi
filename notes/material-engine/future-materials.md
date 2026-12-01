# Future Materials & Seam Extraction Guide

> **Anti-Ossification Rule:** Do **not** build these or extract a unified cross-material schema until **Prototype 1 (Washi Plate)** works cleanly in the workbench. The notes below capture direction and physics targets only—not locked types.

---

## Prototype 2: Volumetric Murmuration Mist

- **Visual Benchmark:** `https://taktile.com/` atmospheric motion section (sweeping long-exposure indigo-dusk and muted ochre currents dissolving seamlessly into a clean light surface below, allowing high-contrast cards to emerge out of the fog).
- **Physical / Optical Behavior to Model:**
  - Long-exposure directional advection field (curl-noise velocity ribbons + multi-pass directional motion-streak accumulation or anisotropic multi-tap smear) rather than sharp 2D dots on straight rails.
  - Vertical optical density ramp that clears cleanly into the target background surface at the lower horizon so foreground typography and UI cards maintain WCAG AA contrast effortlessly.
  - Subtle scroll/time coupling with `prefers-reduced-motion` static equilibrium frame.

---

## Prototype 3: Brutalist Observatory

- **Why earlier attempts failed:** Flat dark CSS backgrounds with `3%` noise and faint gradients read as "dark mode," not concrete architecture.
- **Physical / Spatial Target:**
  - **Architectural depth & perspective:** Monumental board-formed volcanic concrete/basalt geometry with real perspective convergence, deep recessed aperture shadow, and scale.
  - **Aperture light & atmosphere:** A calibrated diagonal shaft of zenith light cutting across volumetric dust/haze with soft penumbra falloff against raw stone seams.
  - **Reflecting pool:** Subtle dark-water reflection/ripple plane at the lower edge catching attenuated aperture light.
  - *(Open prototype decision: evaluate pure procedural WebGL2 raymarched/layered SDF geometry vs. hybrid art-directed architectural depth/normal plate + live WebGL2 light-shaft & water-ripple shader—let the workbench prototype decide.)*

---

## When & How to Extract the Shared Material Engine Seam

Only extract a shared interface **after at least two prototypes (Washi + one other)** are running and visually verified. At that point, inspect what both actually need from the host and extract the **minimum** deep-module port:

1. **Minimal Host Port (`MaterialHost`):**
   - Canvas mount / WebGL2 context acquisition + capability check (`EXT_color_buffer_float`, fallback path).
   - DPR-aware resize lifecycle.
   - Activity-aware `requestAnimationFrame` loop (supports auto-sleep when steady-state, wake on interaction/scroll/resize, and `prefers-reduced-motion`).
   - Normalized inputs (`viewport`, `scrollProgress`, `pointer`, `time`, `reducedMotion`).
2. **Discriminated Union Entry Point (`MaterialSpec`):**
   - Keep each material's parameters isolated inside its own variant so adding Material #4 (`timber`, `slate`, `glass`, etc.) is copying a self-contained folder and adding one union case:
     ```ts
     export type MaterialSpec =
       | { kind: "washi"; config: WashiConfig }
       | { kind: "murmuration"; config: MurmurationConfig }
       | { kind: "observatory"; config: ObservatoryConfig };
     ```
3. **Never share shader internals prematurely:** Each material owns its own passes, FBOs, and math; share only low-level WebGL utilities (shader compile, ping-pong FBO helper, fullscreen quad) once genuinely duplicated.
