mod common;

use common::onboard::{MemConfig, StubApi, run};
use kokumi_cli::domain::onboard::OnboardStage;
use kokumi_cli::ports::ConfigPort;

#[test]
fn full_onboarding_sequence_drops_write_token_at_handover() {
    let cfg = MemConfig::default();
    let api = StubApi::default();
    let csv_path = std::env::temp_dir().join(format!("kokumi-import-{}.csv", std::process::id()));
    std::fs::write(&csv_path, "date,page,visitors\n2026-11-29,/pricing,11\n").unwrap();

    let init = run(&["init", "--url", "https://k.test", "--token", "read_tok", "--write-token", "write_tok"], &cfg, &api, true);
    assert_eq!(init["data"]["stage"], "initialized");
    assert_eq!(run(&["deploy"], &cfg, &api, false)["data"]["human"], true);
    assert_eq!(run(&["deploy"], &cfg, &api, true)["data"]["stage"], "deployed");

    let snip = run(&["snippet", "--platform", "shopify", "--external"], &cfg, &api, true);
    assert!(snip["data"]["snippet"]["script_tag"].as_str().unwrap().contains("data-endpoint=\"https://k.test\""));
    assert_eq!(run(&["verify"], &cfg, &api, true)["data"]["verified"], true);
    assert_eq!(run(&["import", "plausible", "--file", csv_path.to_str().unwrap()], &cfg, &api, true)["data"]["imported_rows"], 1);
    assert_eq!(run(&["goal", "add", "signup", "--kind", "page_reached", "--target", "/thanks"], &cfg, &api, true)["data"]["stage"], "goals_added");
    assert_eq!(api.goals_posted.borrow()[0].0, "write_tok");
    assert!(run(&["digest", "on", "--schedule", "daily"], &cfg, &api, true)["data"]["plan"]["cron_line"].as_str().unwrap().contains("kokumi moved"));

    let hand = run(&["handover"], &cfg, &api, true);
    assert_eq!(hand["data"]["dropped_write_token"], true);
    assert_eq!(hand["data"]["least_privilege_verified"], true);
    assert!(cfg.load().unwrap().0.sites["main"].write_token.is_none());
    assert_eq!(cfg.load_state("main").unwrap().stage, OnboardStage::HandedOver);
    let _ = std::fs::remove_file(csv_path);
}
