mod common;

use common::onboard::{MemConfig, StubApi, run, run_with_deploy};
use common::{BufOut, s};
use kokumi_cli::adapters::run_with_args;
use kokumi_cli::domain::contract::ExitCode;

#[test]
fn dry_run_and_dual_skills_work_without_side_effects() {
    let cfg = MemConfig::default();
    let api = StubApi::default();
    let dry_init = run(&["init", "--url", "https://k.test", "--token", "r", "--dry-run", "--idempotency-key", "k1"], &cfg, &api, true);
    assert_eq!(dry_init["data"]["dry_run"], true);
    assert_eq!(dry_init["data"]["idempotency_key"], "k1");
    assert_eq!(*cfg.save_calls.borrow(), 0);

    run(&["init", "--url", "https://k.test", "--token", "r", "--write-token", "w"], &cfg, &api, true);
    let saves_before = *cfg.save_calls.borrow();
    let csv_path = std::env::temp_dir().join(format!("kokumi-dry-imp-{}.csv", std::process::id()));
    std::fs::write(&csv_path, "date,page,visitors\n2026-11-29,/pricing,5\n").unwrap();

    let dry_imp = run(&["import", "plausible", "--file", csv_path.to_str().unwrap(), "--dry-run"], &cfg, &api, true);
    assert_eq!(dry_imp["data"]["dry_run"], true);
    assert_eq!(*api.imports_posted.borrow(), 0);

    let dry_goal = run(&["goal", "add", "lead", "--kind", "component_submitted", "--target", "lead_form", "--dry-run"], &cfg, &api, true);
    assert_eq!(dry_goal["data"]["dry_run"], true);
    assert!(api.goals_posted.borrow().is_empty());

    let (bad_code, bad_goal) = run_with_deploy(&["goal", "add", "contact", "--kind", "page_reached", "--target", "/contact?sent=1", "--dry-run"], &cfg, &api, Ok(true));
    assert_eq!(bad_code, ExitCode::BadUsage);
    assert_eq!(bad_goal["error"], "invalid_goal");

    let snip = run(&["snippet", "--platform", "astro", "--prod-host", "timelessphoto.ca", "--dry-run"], &cfg, &api, true);
    assert_eq!(snip["data"]["snippet"]["prod_host"], "timelessphoto.ca");
    assert!(snip["data"]["snippet"]["script_tag"].as_str().unwrap().contains("Astro.url.hostname"));

    let dry_hand = run(&["handover", "--dry-run"], &cfg, &api, true);
    assert_eq!(dry_hand["data"]["would_drop_write_token"], true);
    assert_eq!(*cfg.save_calls.borrow(), saves_before);

    let mut read_out = BufOut::default();
    assert_eq!(run_with_args(&s(&["describe", "--format", "skill"]), &mut read_out), ExitCode::Ok);
    assert!(!read_out.stdout.contains("kokumi handover"));

    let mut onb_out = BufOut::default();
    assert_eq!(run_with_args(&s(&["describe", "--format", "onboarding-skill"]), &mut onb_out), ExitCode::Ok);
    assert!(onb_out.stdout.contains("kokumi handover"));
    assert!(onb_out.stdout.contains("kokumi onboard"));

    let mut goal_help = BufOut::default();
    assert_eq!(run_with_args(&s(&["goal", "--help"]), &mut goal_help), ExitCode::Ok);
    let goal_json: serde_json::Value = serde_json::from_str(&goal_help.stdout).unwrap();
    assert_eq!(goal_json["data"]["name"], "goal add");

    let mut digest_help = BufOut::default();
    assert_eq!(run_with_args(&s(&["digest", "--help"]), &mut digest_help), ExitCode::Ok);
    let digest_json: serde_json::Value = serde_json::from_str(&digest_help.stdout).unwrap();
    assert_eq!(digest_json["data"]["name"], "digest on");

    let _ = std::fs::remove_file(csv_path);
}
