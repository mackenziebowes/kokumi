# Day-1 Workbench Bootstrap Checklist

Practical steps for spinning up the standalone **MBSI Material Engine** repository right after moving this folder over.

---

## 1. Initialize Minimal `bun` + Vite + TypeScript Workbench

- Package manager: `bun` only (`bun init`, `bun add`, `bun test`, `bun run dev`, `bun run build`).
- Dependencies: keep minimal (React/Vite + Tailwind if desired for workbench controls + `@fontsource-variable/sora` + `@fontsource-variable/geist` for typography parity). **Zero Playwright.**
- Directory shape (hexagonal, starting strictly with Washi—no global `WorldSpec`):
  ```text
  src/
    materials/
      washi/
        domain/       # WashiSimState machine, StippleFieldOp union, curve/paper math
        ports/        # Canvas/clock/capability interfaces
        adapters/     # WebGL2 shaders, PaperField gen, ping-pong FBOs, canvas mount
    workbench/        # Isolated visual inspector UI: layer toggles, physical sliders, FPS/sleep readout
  tools/
    file-size.ts      # Enforces < 5,000 chars per source/test file
  ```

---

## 2. Port Over Two Essential Quality Gates from Kokumi

1. **`tools/file-size.ts` (`< 5,000`-character gate):**
   - Keep GLSL shader strings, FBO helpers, simulation state machines, and workbench controls in clean modular files strictly under `5,000` characters each.
2. **OKLCH WCAG 2.1 AA Contrast Lint (`contrast.ts` + `contrast.test.ts`):**
   - Already built in Kokumi (`site/src/domain/contrast.ts`); copy it directly so any ink/paper/brass/card pairing tested in the workbench clears `>= 4.5:1` automatically.

---

## 3. Visual QA Loop (Zero Playwright — Chromium / Rotunda Only)

For every prototype pass (`Pass 1` through `Pass 4` in `washi-spec.md`):
1. Run `bun test` (unit-test state transitions, curve arc-length math, rank-ordered lattice distribution, and OKLCH contrast).
2. Run `bun tools/file-size.ts` (0 files over `5,000` chars).
3. Serve the workbench (`bun run dev`) and inspect live renders at desktop (`1440x900`) and mobile (`375x812`) using Chromium / Rotunda or the built-in browser agent, checking:
   - Paper realism at `100%` zoom (does it look like fibrous kozo with subtle raking light, not TV static?).
   - Wet ink transition (`t = 0.2s`, `t = 1.0s`, `t = 2.5s` settled/sleeping): anisotropic fiber tendrils, valley granulation, *nijimi* dark rims, zero muddy grey alpha smear.
   - Stipple animation sweep: zero frame-to-frame popping or flickering across `stroke`, `area`, and `gradient` modes.
   - Brass hairlines: sharp `fwidth` anti-aliasing, crisp hydrophobic layering over ink, subtle anisotropic specular shift.
4. Critique ruthlessly with `self-critic`, fix P0/P1 defects, and re-capture before advancing to the next layer.
