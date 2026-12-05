use crate::domain::registry::DescribePayload;

const READ_COMMANDS: &[&str] = &["describe", "health", "moved", "post", "agents", "citations", "campaigns", "privacy", "reading", "ladder", "since"];

/// Render the high-trust Markdown onboarding runbook for AI agents and technical founders.
pub fn render_onboarding_skill(spec: &DescribePayload) -> String {
    let mut out = String::from("# Kokumi Onboarding Skill\n\n");
    out.push_str("## 1. Start or resume\n\n");
    out.push_str("Run `kokumi onboard` first. It checks local config, `kokumi/wrangler.jsonc` (or `wrangler.jsonc`), embedded/local Worker readiness, and Wrangler auth, then prints `next_action`.\n");
    out.push_str("Note: `kokumi deploy` works standalone in any client repo (the CLI embeds the prebuilt Worker bundle and `schema.sql`) and works before `kokumi init` so you can deploy first and save your `*.workers.dev` URL afterward.\n\n");
    out.push_str("## 2. Cloudflare Worker, D1 & secrets bootstrap\n\n");
    out.push_str("1. Run `kokumi deploy --init-config` in your site repo to create `kokumi/wrangler.jsonc`, then set `ALLOWED_ORIGINS` and `CANONICAL_HOST`.\n");
    out.push_str("2. `bunx wrangler d1 create <db-name>` (paste `database_id` into `kokumi/wrangler.jsonc`).\n");
    out.push_str("3. Run `kokumi deploy --apply-schema` (applies embedded `schema.sql` to D1 and deploys the embedded Worker).\n");
    out.push_str("4. Set `VISITOR_SALT` (`openssl rand -hex 32` piped to `bunx wrangler secret put VISITOR_SALT --config kokumi/wrangler.jsonc`).\n");
    out.push_str("5. Create tokens with `kokumi token add`. The CLI hashes them into D1 `api_tokens` with your existing Wrangler login and prints the raw token once:\n");
    out.push_str("   - `kokumi token add --scope read --label owner --expires 365d`\n");
    out.push_str("   - `kokumi token add --scope config --label \"analytics agent\"` for goals, links, and markers only\n");
    out.push_str("   - `kokumi token add --scope write --label import` only when you need `kokumi import` or `kokumi link archive`\n");
    out.push_str("   Revoke with `kokumi token revoke <id>`. A lost token cannot be recovered. `goal add`, `link add`, and `mark` mint a 12 hour config token themselves when none is saved.\n");
    out.push_str("6. Only rebuilding the Worker from Kokumi source requires Rust + `wasm32-unknown-unknown` + `worker-build`.\n\n");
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
