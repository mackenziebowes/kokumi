# Prototype 1: Washi Plate — Physical & WebGL2 Architecture

The **Washi Plate** is not four unrelated CSS/Canvas overlays. It is a single **physically coupled WebGL2 pipeline** where the kozo paper substrate governs how wet sumi ink spreads, how stipple dots break across fiber ridges, and why metallic brass hairlines sit crisp and hydrophobic on top.

---

## Core Architectural Insight: "Dry-Bake + Live Perturbation"

Running a floating-point fluid simulation every frame at 60fps wastes mobile battery and turns wet ink into uniform grey mud. Instead, split animation into two complementary timescales:

1. **Event-Driven Capillary Burst (Simulation Pass — sleeps at 0% GPU when dry):**
   - When a brush stroke lands (on load, scroll-enter, replay, or pointer trigger), the ping-pong capillary FBO steps only while active wetness remains ($W > \varepsilon$, typically 1.5–2.5 seconds).
   - Once evaporated, pigment is locked in the dry deposition buffer and the simulation loop enters `sleeping` (**0 simulation cost**).
2. **Perpetual Low-Cost Live Surface (Composite Pass — ~0.2 ms/frame):**
   - While dried strokes sit locked inside the kozo grain, **rank-ordered density-field stippling** and **anisotropic brass specular glints** animate smoothly at 60fps against scroll/pointer/time.

Explicit state machine for Washi simulation lifecycle:
```ts
type WashiSimState =
  | { status: "idle" }
  | { status: "wetting"; activeWetness: number; elapsedMs: number }
  | { status: "drying"; activeWetness: number; elapsedMs: number }
  | { status: "sleeping"; driedAtMs: number }
  | { status: "reduced-motion" };
```

---

## The 4 Physically Coupled Layers

### Layer 1: Kozo Paper Field (`PaperField` — precomputed once per init/resize)
- **What it stores (`RGBA16F` or packed `RGBA8` texture):**
  - `R` — **Deckle Heightfield** $H(x,y) \in [0,1]$: multi-octave organic sheet undulation + finer pulp grain.
  - `G` — **Fiber Tangent Angle** $\theta(x,y) \in [0,1]$ (mapped to $[0, \pi]$): long, directional swirling mulberry (*kozo*) filaments generated via domain-warped anisotropic noise/fibers.
  - `B` — **Fiber Ridge Mask** $F(x,y) \in [0,1]$: sparse bright/raised long strands that resist ink slightly and catch raking light.
  - `A` — **Porosity** $P(x,y) \in [0,1]$: local absorbency controlling capillary spread speed.
- **Visual rendering:** Warm kozo paper base (`oklch(0.962 0.009 84)`-range) shaded with subtle directional raking-light normals derived from $\nabla H$, so the sheet reads as real fibrous paper rather than uniform beige or Perlin TV static.
- **Physical role:** Feeds directly into Layer 2 (anisotropic capillary advection & valley granulation) and Layer 3 (stipple grain modulation).

### Layer 2: Wet Bleeding Sumi Brush Strokes (Ping-Pong `RGBA16F` Capillary Simulation)
Requires `EXT_color_buffer_float` (with graceful `RGBA8` / pre-baked fallback check if unavailable).
- **Channel layout per ping-pong FBO texel:**
  - `R` — **Free Water Front** $W(x,y)$: diffuses outward each substep.
  - `G` — **Mobile Pigment** $M(x,y)$: carried by water flow and outward capillary flux.
  - `B` — **Deposited Dry Pigment** $D(x,y)$: permanently settled into paper fibers as water evaporates.
  - `A` — **Wet Edge / Stain History**: tracks peak front for subtle tide-line memory.
- **Physical rules per simulation step:**
  1. **Anisotropic Diffusion:** Water flux $\mathbf{J}$ weights diffusion stronger parallel to local kozo fiber tangent $\mathbf{t}(\theta) = (\cos\theta, \sin\theta)$ and scales with porosity $P(x,y)$, producing organic feathered *nijimi* tendrils instead of isotropic Gaussian blur.
  2. **Evaporation & *Nijimi* Edge Darkening:** Water evaporates fastest at thin boundary edges; outward capillary advection carries mobile pigment $M$ toward the drying rim, concentrating a crisp dark edge halo around soft inner washes.
  3. **Valley Granulation:** Pigment transfers from mobile $M$ into dry $D$ faster in low paper valleys ($1 - H$) and slower across raised fiber ridges $F$, leaving authentic raw paper speckles inside heavy strokes.
  4. **Brush Stroke Injection:** Strokes enter by arc-length progress $s \in [0, L]$ along spline curves (varying width, bristle dry-brush split via fiber mask, and initial water/pigment load), so strokes visibly sweep across the paper and bleed wetly in real time.
- **Optical compositing (Beer-Lambert Subtractive Absorption):**
  - Never alpha-blend grey over beige. Composite dry + mobile sumi pigment using Beer-Lambert absorption against the warm kozo reflectance:
    $$\text{color}_{\text{inked}} = \text{paperColor} \cdot \exp\big(-\sigma_{\text{sumi}} \cdot (D + \alpha M)\big)$$
    *(tuning $\sigma_{\text{sumi}}$ RGB absorption coefficients gives sumi-indigo's warm-cool depth rather than dead neutral `#000`)*

### Layer 3: Unified Density-Field Stippling (Strokes + Areas + Gradient Fields)
- **Key insight:** Strokes, masked areas, and animated gradient fields are **not** three separate particle systems. All three compile into one continuous scalar density field:
  $$\rho(x, y, t) = \text{clamp}\Big(\sum \text{FieldOp}_k(x, y, t),\; 0,\; 1\Big)$$
  where `FieldOp` is a discriminated union:
  ```ts
  type StippleFieldOp =
    | { kind: "stroke"; points: Vec2[]; radius: number; flowSpeed: number }
    | { kind: "area"; bounds: Rect; falloff: number; density: number }
    | { kind: "gradient"; angleRad: number; start: number; end: number; driftHz: number };
  ```
- **Flicker-free rendering via Rank-Ordered Blue-Noise / Poisson-Disk Lattice:**
  - Precompute once on init a repeatable tiled **blue-noise / Poisson-disk dot lattice** (Voronoi-relaxed or void-and-cluster rank texture $T(u,v) \in [0, 1]$ + dot center offsets).
  - In the fragment shader, each candidate dot cell evaluates:
    - Local target density $\rho(x, y, t)$ attenuated gently by raised fiber ridges $F(x,y)$ and existing dry sumi density.
    - Activation: `dotWeight = smoothstep(T - softness, T + softness, rho)`.
  - **Why this solves the hardest stippling animation bug:** As $\rho(x, y, t)$ sweeps across a stroke, breathes over an area, or drifts as a gradient wave, dots smoothly appear and recede in deterministic rank order—**zero strobing, zero popping, zero overlapping clusters**, and crisp single-pixel/subpixel ink dots at any DPR.

### Layer 4: Non-Bleeding Metallic Brass Hairlines
- **Why it comes last:** Brass ruling-pen lines are hydrophobic and sit *on top* of absorbed sumi/stipples without bleeding into paper capillaries.
- **Rendering:**
  - Screen-space anti-aliased parametric curves / polyline SDFs using `fwidth(dist)` for razor-sharp hairline precision (`0.75px–1.25px` visual weight) at any zoom or DPR.
  - Animated cleanly by arc-length $s \in [0, L]$ (`drawProgress` easing from $0 \to 1$).
- **Metallic Shading:**
  - Not flat yellow-brown hex. Compute curve tangent $\mathbf{T}$ and subtly modulate tarnished brass base albedo with an anisotropic specular glint ($\langle \mathbf{T}, \mathbf{L}_{\text{scroll/pointer}} \rangle$) plus tiny micro-breaks only where high dry paper fiber peaks interrupt very faint passes—making it read immediately as real drafted metal ink over paper.

---

## Workbench Prototype Sequence (4 Steps)

Build inside an isolated Washi Workbench with live sliders (`paperRoughness`, `fiberStrength`, `bleedRate`, `evaporation`, `stippleDensity`, `brassGlint`), per-layer solo/mute switches, `Replay Wet Stroke`, and `Step Frame`:

1. **Pass 1 — Kozo Paper Field:** Synthesize $H, \theta, F, P$ texture once; verify raking-light paper realism at `1440px` and `375px` before adding ink.
2. **Pass 2 — Capillary Wet Bleed + Beer-Lambert:** Wire ping-pong `RGBA16F` advection along $\theta$, *nijimi* border darkening, valley granulation, and auto-sleep once dry. Verify animated stroke sweep + freeze.
3. **Pass 3 — Unified Density-Field Stippling:** Generate void-and-cluster / Poisson rank lattice; test all 3 `StippleFieldOp` variants (`stroke`, `area`, `gradient`) animating smoothly with zero popping.
4. **Pass 4 — Non-Bleeding Brass Hairlines & Full Stack Critique:** Add arc-length ruling-pen animation + anisotropic glint; run full Chromium visual `self-critic` across all 4 coupled layers and measure GPU ms/frame.
