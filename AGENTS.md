# Kokumi

Agent-friendly analytics by [MBSI](https://mackenziebowes.com)

## Project conventions
- Use bun for installs, scripts, tests and running code. Never npm, yarn or pnpm.
- Model stateful logic as explicit state machines so each state and transition can be tested on its own.
- Prefer discriminated union types for variants, so new cases can be added later without reworking callers.
- Organize features with hexagonal architecture: domain core in the middle, ports as interfaces, adapters at the edges.
- Keep every file under 5,000 characters. Split by responsibility before you hit that limit.
