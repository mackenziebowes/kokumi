mod common;

use std::{fs, path::PathBuf, time::{SystemTime, UNIX_EPOCH}};

use common::{BufOut, s, onboard::{MemConfig, StubApi, StubDeploy, run, run_with_deploy}};
use kokumi_cli::adapters::embedded_worker::{StagedBundle, has_embedded_worker};
use kokumi_cli::adapters::run_with_all_ports;
use kokumi_cli::adapters::wrangler::{WranglerDeployAdapter, resolve_plan_in_dir};
use kokumi_cli::domain::{contract::ExitCode, onboard_report::LocalPrereqs, wrangler_cfg::prepare_staged_config};
use kokumi_cli::ports::DeployPlan;

struct Tmp(PathBuf);
impl Tmp {
    fn new(tag: &str) -> Self {
        let ns = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
        let dir = std::env::temp_dir().join(format!("kokumi-t-{tag}-{}-{ns}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        Self(dir)
    }
}
impl Drop for Tmp {
    fn drop(&mut self) { let _ = fs::remove_dir_all(&self.0); }
}

fn call(args: &[&str], m: &MemConfig, a: &StubApi, w: &WranglerDeployAdapter) -> (ExitCode, String) {
    let mut out = BufOut::default();
    let c = run_with_all_ports(&s(args), m, a, w, &mut out, 1_796_054_400);
    (c, out.stdout)
}

#[test]
fn init_config_writes_once_and_refuses_overwrite() {
    let tmp = Tmp::new("init");
    let cfg = tmp.0.join("kokumi/wrangler.jsonc");
    let p = cfg.to_str().unwrap();
    let (m, a, w) = (MemConfig::default(), StubApi::default(), WranglerDeployAdapter);

    assert_eq!(call(&["deploy", "--init-config", "--site", "timelessphoto", "--config", p, "--dry-run"], &m, &a, &w).0, ExitCode::Ok);
    assert!(!cfg.exists());

    assert_eq!(call(&["deploy", "--init-config", "--site", "timelessphoto", "--config", p], &m, &a, &w).0, ExitCode::Ok);
    assert!(fs::read_to_string(&cfg).unwrap().contains("kokumi-timelessphoto"));

    let (c2, out2) = call(&["deploy", "--init-config", "--config", p], &m, &a, &w);
    assert_eq!(c2, ExitCode::Error);
    assert_eq!(serde_json::from_str::<serde_json::Value>(&out2).unwrap()["error"], "init_config_failed");
}

#[test]
fn resolves_kokumi_subdir_embedded_vs_local_source_and_missing_bundle() {
    let tmp = Tmp::new("plan");
    fs::write(tmp.0.join("wrangler.jsonc"), r#"{"name":"root"}"#).unwrap();
    fs::create_dir_all(tmp.0.join("kokumi")).unwrap();
    fs::write(tmp.0.join("kokumi/wrangler.jsonc"), r#"{"name":"kokumi-tp","d1_databases":[{"binding":"DB","database_name":"kokumi-tp","database_id":"id1"}]}"#).unwrap();

    assert_eq!(resolve_plan_in_dir(&tmp.0, None, true).unwrap(), DeployPlan::EmbeddedBundle { config_path: "kokumi/wrangler.jsonc".into(), database_name: Some("kokumi-tp".into()) });
    assert_eq!(resolve_plan_in_dir(&tmp.0, None, false).unwrap(), DeployPlan::MissingBundle { config_path: "kokumi/wrangler.jsonc".into() });

    fs::create_dir_all(tmp.0.join("kokumi/build/worker")).unwrap();
    fs::write(tmp.0.join("kokumi/build/worker/shim.mjs"), "export default {};").unwrap();
    fs::write(tmp.0.join("kokumi/wrangler.jsonc"), r#"{"name":"kokumi-tp","main":"build/worker/shim.mjs"}"#).unwrap();
    assert_eq!(resolve_plan_in_dir(&tmp.0, None, true).unwrap(), DeployPlan::LocalSource { config_path: Some("kokumi/wrangler.jsonc".into()), database_name: None });
}

#[test]
fn staged_bundle_writes_expected_files_and_cleans_up_on_drop() {
    if !has_embedded_worker() { return; }
    let (staged_json, _) = prepare_staged_config(r#"{"name":"kokumi-tp","vars":{"CANONICAL_HOST":"timelessphoto.ca"}}"#).unwrap();
    let dir = {
        let bundle = StagedBundle::create(&staged_json).unwrap();
        for rel in ["wrangler.json", "schema.sql", "assets/visit.js", "build/worker/shim.mjs", "build/index.js", "build/index_bg.wasm", "build/package.json"] {
            assert!(bundle.dir.join(rel).is_file(), "missing {rel}");
        }
        bundle.dir.clone()
    };
    assert!(!dir.exists());
}

#[test]
fn dry_run_apply_schema_and_embedded_onboard_report_expected_fields() {
    let (m, a) = (MemConfig::default(), StubApi::default());
    let dry = run(&["deploy", "--dry-run", "--apply-schema"], &m, &a, true);
    assert!(dry["data"]["commands"].as_array().unwrap().iter().any(|v| v.as_str().unwrap_or("").contains("wrangler d1 execute")));
    assert_eq!(dry["data"]["apply_schema"], true);

    let mut out = BufOut::default();
    let stub = StubDeploy { authed: Ok(true), prereqs: LocalPrereqs { has_wrangler_config: true, has_worker_bundle: true, embedded_worker: true } };
    assert_eq!(run_with_all_ports(&s(&["onboard", "--format", "human"]), &m, &a, &stub, &mut out, 1_796_054_400), ExitCode::Ok);
    assert!(out.stdout.contains("Worker bundle: embedded"));
    let _ = run_with_deploy(&["deploy", "--dry-run"], &m, &a, Ok(true));
}
