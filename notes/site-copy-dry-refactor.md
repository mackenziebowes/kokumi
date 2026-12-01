# Site copy needs a DRY pass (noted 2026-12-01)

Found while building the Docs Dispatch Hub (`/docs`). Out of scope for that mission; logged here.

## What's wrong

Facts about the product are written by hand in many places, so they can drift apart:

- "15 CLI commands" is written into `site/src/content/docs-hub.ts` (triage card). It should come from the CLI Codex data (`codex-cli-*.ts`).
- The `.md` twin list is repeated in `docs-hub.ts` (`machineLinks`), `domain/docs-quest-io.ts` (`buildAgentHandoff`), `domain/docs-dispatch.ts` (`presetTwins`) and `content/docs-hub-tokens.ts`.
- Done-gate commands repeat between `docs-loadouts.ts` and `docs-hub.ts` (`onboardingTrack`).
- Quest node titles and summaries repeat between `docs-quest-data.ts` and `docs-hub.ts`.
- Privacy facts (`RAW_IP_OPT_IN=false`, 24-hex daily salt, unlinked `geo_hits`) repeat across the privacy docs, the hub and the loadouts.
- The `/docs` triage cards and the dispatcher presets name the same four situations with different words (Mackenzie said asking twice is fine for now).

## What to do

Give each fact one typed source (counts derived from data, a single docs-route registry with `.md` paths and done gates), and have every page and serializer read from it.
