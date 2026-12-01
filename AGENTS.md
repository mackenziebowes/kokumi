# Kokumi

Agent-friendly analytics by [MBSI](https://mackenziebowes.com)

## Project conventions
- Use bun for installs, scripts, tests and running code. Never npm, yarn or pnpm.
- Model stateful logic as explicit state machines so each state and transition can be tested on its own.
- Prefer discriminated union types for variants, so new cases can be added later without reworking callers.
- Organize features with hexagonal architecture: domain core in the middle, ports as interfaces, adapters at the edges.
- Product source and tests stay under 5,000 characters; copied shadcn UI does not.
- No eyebrows in UI copy (no throat-clearing kickers announcing the section you're about to write). Start directly in the action.
- Use sans-serif display titles: `Sora` for headings (geometric futurist sans) paired with `Geist` body and tabular monospace telemetry. Never serif titles.
- Prefer CSS Grid over Flexbox for layout, especially around dynamic or stateful data, so changing content does not cause wrapping jumps.
