use crate::domain::command::CliOutput;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::err_out;
use crate::domain::token::{self, LIST_SQL};
use crate::domain::write_opts::WriteOptions;
use crate::ports::DeployPort;

pub fn run_token_list(deploy: &dyn DeployPort, local: bool) -> CliOutput {
    let stdout = match deploy.d1_execute(LIST_SQL, local) { Ok(s) => s, Err(e) => return err_out("d1_failed", e, "kokumi token list --local", true, ExitCode::Error) };
    let rows = match token::d1_rows(&stdout) { Ok(v) => v, Err(e) => return err_out("d1_failed", e, "kokumi token list", true, ExitCode::Error) };
    let tokens: Vec<_> = rows.into_iter().map(|mut row| { row.as_object_mut().map(|o| o.remove("token_hash")); row }).collect();
    success_out("token list", None, None, serde_json::json!({"tokens": tokens, "local": local}), None, vec!["kokumi token revoke"], vec![], ExitCode::Ok)
}

pub fn run_token_revoke(deploy: &dyn DeployPort, id: &str, opts: WriteOptions, local: bool, now_secs: i64) -> CliOutput {
    let sql = match token::revoke_sql(id, now_secs.saturating_mul(1000)) {
        Ok(s) => s,
        Err(msg) => return err_out("invalid_token_id", msg.to_string(), "kokumi token revoke <id>", false, ExitCode::BadUsage),
    };
    if opts.dry_run {
        return success_out("token revoke", None, None, serde_json::json!({"dry_run": true, "token_id": id, "local": local}), None, vec!["kokumi token list"], vec![], ExitCode::Ok);
    }
    let stdout = match deploy.d1_execute(&sql, local) { Ok(s) => s, Err(e) => return err_out("d1_failed", e, "kokumi token revoke <id>", true, ExitCode::Error) };
    let rows = token::d1_rows(&stdout).unwrap_or_default();
    if rows.is_empty() {
        return err_out("token_not_found", format!("No active token `{id}`."), "kokumi token list", false, ExitCode::Error);
    }
    success_out("token revoke", None, None, serde_json::json!({"revoked": id, "local": local}), None, vec!["kokumi token list"], vec![], ExitCode::Ok)
}
