use crate::domain::campaigns::sanitize_link;
use crate::domain::campaigns_md::render_links_md;
use crate::domain::cmd_types::CitationsFormat;
use crate::domain::command::CliOutput;
use crate::domain::config::resolve_site;
use crate::domain::contract::ExitCode;
use crate::domain::envelope::success_out;
use crate::domain::errors::{FailedCommand, api_err, config_err};
use crate::ports::{ApiPort, ConfigPort};

pub fn run_link_list(cfg: &dyn ConfigPort, api: &dyn ApiPort, site_req: Option<&str>, channel: Option<String>, format: CitationsFormat) -> CliOutput {
    let (loaded, warns) = match cfg.load() { Ok(v) => v, Err(e) => return config_err(e) };
    let (site, entry) = match resolve_site(&loaded, site_req) { Ok(v) => v, Err(e) => return config_err(e) };
    let res = match api.fetch_campaign_links(entry) { Ok(v) => v, Err(e) => return api_err(e, FailedCommand::Other) };
    let parsed = crate::domain::link_rows::link_rows(&res, &channel);
    if format == CitationsFormat::Markdown {
        return CliOutput { stdout: render_links_md(&parsed), stderr: None, exit_code: ExitCode::Ok };
    }
    let links: Vec<_> = parsed.into_iter().map(sanitize_link).collect();
    success_out("link list", Some(site.into()), None, serde_json::json!({ "links": links }), None, vec!["kokumi campaigns", "kokumi link add"], warns, ExitCode::Ok)
}
