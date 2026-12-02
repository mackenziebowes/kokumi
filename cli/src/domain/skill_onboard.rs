use crate::domain::registry::DescribePayload;

const READ_COMMANDS: &[&str] = &["describe", "health", "moved", "post", "agents", "citations", "campaigns", "privacy"];

/// Render the high-trust Markdown onboarding runbook for AI agents and technical founders.
pub fn render_onboarding_skill(spec: &DescribePayload) -> String {
    let mut out = String::from("# Kokumi Onboarding Skill\n\n");
    out.push_str("## 1. Start or resume\n\n");
    out.push_str("Run `kokumi onboard` first. It checks local config, `wrangler.jsonc`, `build/worker/shim.mjs`, and Wrangler auth, then prints `next_action`.\n");
    out.push_str("Note: `kokumi deploy` works before `kokumi init` so you can deploy first and save your `*.workers.dev` URL afterward.\n\n");
    out.push_str("## 2. Cloudflare Worker, D1 & secrets bootstrap\n\n");
    out.push_str("1. Copy `wrangler.example.jsonc` to `wrangler.jsonc` and set `ALLOWED_ORIGINS` (for external sites) plus your D1 ID.\n");
    out.push_str("2. `bunx wrangler d1 create kokumi` (paste `database_id` into `wrangler.jsonc`).\n");
    out.push_str("3. `bunx wrangler d1 execute kokumi --remote --file schema.sql`\n");
    out.push_str("4. Set `VISITOR_SALT` (`openssl rand -hex 32` piped to `bunx wrangler secret put VISITOR_SALT`).\n");
    out.push_str("5. Choose an auth setup matching `src/auth.rs`:\n");
    out.push_str("   - **Read-only quick path:** `openssl rand -hex 32` piped to `bunx wrangler secret put READ_TOKEN`.\n");
    out.push_str("   - **Scoped read + temporary write (for `import` / `goal add`):** hash tokens via `sha256sum` and insert into D1 `api_tokens` (`scope='read'` and `scope='write'`), then revoke the write row on handover:\n");
    out.push_str("     `UPDATE api_tokens SET revoked_at = unixepoch()*1000 WHERE token_id = 'bootstrap-write';`\n");
    out.push_str("6. Rebuilding the Worker requires Rust + `wasm32-unknown-unknown` + `worker-build` (or a prebuilt `build/` bundle).\n\n");
    out.push_str("## 3. Safety & human pause gates\n\n");
    out.push_str("- Run `--dry-run` before mutating remote state and save the echoed `idempotency_key`.\n");
    out.push_str("- Prefer `--token-env KOKUMI_READ_TOKEN` and `--write-token-env KOKUMI_WRITE_TOKEN` on `kokumi init` to keep secrets off process argv.\n");
    out.push_str("- Pause for human confirmation (`human: true`) on `bunx wrangler login`, pasting the CMS snippet, and choosing conversion goals.\n\n");
    out.push_str("## 4. Onboarding commands\n\n");
    for cmd in spec.commands.iter().filter(|c| !READ_COMMANDS.contains(&c.name)) {
        out.push_str(&format!("- `kokumi {}` ({}) — {} ({})\n", cmd.name, cmd.status, cmd.summary, cmd.when_to_use));
        for a in &cmd.args {
            let req = if a.required { "required" } else { "optional" };
            out.push_str(&format!("  - `{}` ({req}): {}\n", a.name, a.description));
        }
    }
    out.push_str("\n## 5. Handover rule\n\n");
    out.push_str("Always finish with `kokumi handover` to drop `write_token`, confirm `least_privilege_verified: true` (403 on write routes), and switch to `kokumi describe --format skill`.\n");
    out
}
