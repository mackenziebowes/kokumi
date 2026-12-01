mod common;

use common::onboard::{MemConfig, StubApi, run, run_raw, run_with_deploy};
use kokumi_cli::domain::contract::ExitCode;
use kokumi_cli::domain::onboard::OnboardStage;
use kokumi_cli::ports::ConfigPort;

#[test]
fn full_onboarding_sequence_supports_deploy_first_and_drops_write_token() {
    let cfg = MemConfig::default();
    let api = StubApi::default();
    let csv_path = std::env::temp_dir().join(format!("kokumi-import-{}.csv", std::process::id()));
    std::fs::write(&csv_path, "date,page,visitors\n2026-11-29,/pricing,11\n").unwrap();

    let pre = run(&["onboard"], &cfg, &api, false);
    assert_eq!(pre["data"]["configured"], false);
    assert_eq!(pre["data"]["next_action"]["command"], "bunx wrangler login");

    let (hcode, human) = run_raw(&["onboard", "--format", "human"], &cfg, &api, Ok(false));
    assert_eq!(hcode, ExitCode::Ok);
    assert!(human.contains("[ ] deploy:") && human.contains("Next (human): bunx wrangler login"));

    assert_eq!(run(&["deploy"], &cfg, &api, false)["data"]["human"], true);
    let (_, missing) = run_with_deploy(&["deploy"], &cfg, &api, Err("wrangler_not_found: missing".into()));
    assert_eq!(missing["data"]["human"], true);

    let deployed = run(&["deploy"], &cfg, &api, true);
    assert_eq!(deployed["data"]["stage"], "deployed");
    assert_eq!(deployed["next"][0], "kokumi init");

    let init = run(&["init", "--url", "https://k.test/", "--token", "read_tok", "--write-token", "write_tok"], &cfg, &api, true);
    assert_eq!(init["data"]["url"], "https://k.test");
    assert_eq!(init["data"]["stage"], "deployed");
    assert_eq!(run(&["onboard"], &cfg, &api, true)["data"]["next_action"]["step"], "snippet");

    let snip = run(&["snippet", "--platform", "shopify", "--external"], &cfg, &api, true);
    assert!(snip["data"]["snippet"]["script_tag"].as_str().unwrap().contains("data-endpoint=\"https://k.test\""));

    let verified = run(&["verify"], &cfg, &api, true);
    assert_eq!(verified["data"]["verified"], true);
    assert!(verified["data"]["matched_path"].as_str().unwrap().starts_with("/__kokumi_verify_"));

    assert_eq!(run(&["import", "plausible", "--file", csv_path.to_str().unwrap()], &cfg, &api, true)["data"]["imported_rows"], 1);
    assert_eq!(run(&["goal", "add", "signup", "--kind", "page_reached", "--target", "/thanks"], &cfg, &api, true)["data"]["stage"], "goals_added");
    assert_eq!(api.goals_posted.borrow()[0].0, "write_tok");
    assert!(run(&["digest", "on", "--schedule", "daily"], &cfg, &api, true)["data"]["plan"]["cron_line"].as_str().unwrap().contains("kokumi moved"));

    let hand = run(&["handover"], &cfg, &api, true);
    assert_eq!(hand["data"]["dropped_write_token"], true);
    assert_eq!(hand["data"]["least_privilege_verified"], true);
    assert!(cfg.load().unwrap().0.sites["main"].write_token.is_none());
    assert_eq!(cfg.load_state("main").unwrap().stage, OnboardStage::HandedOver);

    let done = run(&["onboard"], &cfg, &api, true);
    assert_eq!(done["data"]["complete"], true);
    let _ = std::fs::remove_file(csv_path);
}

#[test]
fn validates_urls_env_tokens_canary_verify_and_blocks_insecure_handover() {
    let cfg = MemConfig::default();
    let mut api = StubApi::default();
    api.suppress_views = true;
    api.allow_write_on_read = true;

    let (bad_code, bad_url) = run_with_deploy(&["init", "--url", "http://example.com", "--token", "r"], &cfg, &api, Ok(true));
    assert_eq!(bad_code, ExitCode::BadUsage);
    assert_eq!(bad_url["error"], "invalid_url");

    unsafe {
        std::env::set_var("KOKUMI_TEST_READ_TOK", "env_read");
        std::env::set_var("KOKUMI_TEST_WRITE_TOK", "env_write");
    }
    let ok = run(&["init", "--url", "https://k.test", "--token-env", "KOKUMI_TEST_READ_TOK", "--write-token-env", "KOKUMI_TEST_WRITE_TOK"], &cfg, &api, true);
    unsafe {
        std::env::remove_var("KOKUMI_TEST_READ_TOK");
        std::env::remove_var("KOKUMI_TEST_WRITE_TOK");
    }
    assert_eq!(ok["data"]["has_write_token"], true);

    let (vcode, vfail) = run_with_deploy(&["verify"], &cfg, &api, Ok(true));
    assert_eq!(vcode, ExitCode::Error);
    assert_eq!(vfail["data"]["verified"], false);
    assert_eq!(cfg.load_state("main").unwrap().stage, OnboardStage::Initialized);

    let (hcode, hfail) = run_with_deploy(&["handover"], &cfg, &api, Ok(true));
    assert_eq!(hcode, ExitCode::Error);
    assert_eq!(hfail["data"]["least_privilege_verified"], false);
    assert_eq!(hfail["data"]["human"], true);
    assert_ne!(cfg.load_state("main").unwrap().stage, OnboardStage::HandedOver);
}
