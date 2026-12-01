# Kokumi Remaining Build Plan Queue

Paced planning queue (one phase every ~4 minutes, grounded in `notes/kokumi-cli-design.html`, `notes/kokumi-monetization.html`, `notes/kokumi-site-ia.html`, and the live codebase).

- [x] **Phase 1 — CLI Phase 2: Safety & Token Scoping** -> `notes/plan-cli-phase-2-safety.md`
  Scope: `--raw`, `--budget`, canary injection CI, API rate limits + per-token audit logging, scoped tokens (`read`, `write`, `admin`) replacing single `READ_TOKEN`.
- [x] **Phase 2 — CLI Phase 3: Privacy & Data Quality** -> `notes/plan-cli-phase-3-privacy-quality.md`
  Scope: daily-rotating never-stored salt at the edge, raw IP removed from D1 with per-site opt-in, confidence bands across API + CLI, canary page, `kokumi privacy --table` feeding `site/`.
- [x] **Phase 3 — CLI Phase 4: Post Scorecard & Agents** -> `notes/plan-cli-phase-4-post-agents.md`
  Scope: `kokumi post <slug>` with day 1/7/30 medians + `/api/v1/posts`, `kokumi agents --cited` with `cited-confirmed` and `cited-likely`.
- [x] **Phase 4 — CLI Phase 5: Onboarding & Distribution** -> `notes/plan-cli-phase-5-onboarding.md`
  Scope: `init`, `deploy`, `snippet`, `verify`, `import`, `goal add`, `digest on`, onboarding skill, handover, signed binaries & release page.
- [x] **Phase 5 — CLI Phase 6: Cost Guards & Loud Failures** -> `notes/plan-cli-phase-6-cost-guards.md`
  Scope: Cloudflare free-plan limit guards in `health`, exit code 5 alerts, loud failure guarantees.
- [x] **Phase 6 — Site Phase: Core Docs & Live Demo** -> `notes/plan-site-docs-demo.md`
  Scope: `/docs/cli`, `/docs/self-hosting`, `/docs/api`, `/docs/data-and-privacy` fed from `kokumi privacy --table`, `/features/edge-analytics`, `/features/dashboard`, and live `/demo`.
- [x] **Phase 7 — UX/UI Phase: Usability, Ontology & Design Elevation** -> `notes/plan-ux-ui-elevation.md`
  Scope: Tabled Phase 1A usability/ontology items (#4, #6, #8) plus elevating the self-hosted dashboard and marketing site UX/UI.
