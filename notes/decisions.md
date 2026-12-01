# Kokumi Locked Architectural Decisions

1. **Daily-rotating salt:** Use `SHA-256(VISITOR_SALT || day)` at the edge—zero Durable Object overhead or extra bindings.
2. **Privacy & Geo:** Store `country`, `region`, and `city` solely in an unlinked daily aggregate table (`geo_hits (day, country, region, city, n)`). Drop `ip`, `asn`, `network`, `region`, and `city` from `views` everywhere (zero EU/non-EU split, zero user compliance toggles).
3. **`visit.js` progressive enhancement:** Cloudflare in front gives full edge superpowers (AI agents, `.md` twins, `llms.txt`, same-origin beacon); non-Cloudflare CMS sites get graceful CORS `data-endpoint` beacon powers.
4. **OSS dashboard:** Local-first against `chmod 600` read token (`kokumi dashboard` / `bun run dev`), keeping the collector Worker pure.
5. **Onboarding (`import` + `goals`):** Ship both in Phase 5 alongside a `SCHEMA-UPDATE.md` drift guide so users' agents can adapt to export changes and open upstream PRs.
6. **Cross-phase alignments:** Unified `GET /api/v1/health` schema, pure-Rust HTTP client in Phase 5, monetization alignment in Phase 6, and CLI ontology/usability (#4, #6, #8) resolved before Phase 2.
