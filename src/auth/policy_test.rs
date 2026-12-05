use super::*;

#[test]
fn scope_hierarchy_and_token_states_work() {
    assert_eq!(TokenScope::Config.name(), "config");
    assert!(TokenScope::Admin.allows(TokenScope::Read));
    assert!(TokenScope::Write.allows(TokenScope::Read));
    assert!(TokenScope::Write.allows(TokenScope::Config));
    assert!(!TokenScope::Read.allows(TokenScope::Write));
    assert!(!TokenScope::Config.allows(TokenScope::Read));
    assert!(!TokenScope::Read.allows(TokenScope::Config));
    assert!(same_const_time("abc", "abc") && !same_const_time("abc", "abd"));
    assert_eq!(hash_token("kkm_test"), "0dba02119e3e002deaa7b308c918c79b553a931e7ae75503dff646c87bedf226");

    let tok = StoredToken {
        token_id: "kkm_1".into(), scope: TokenScope::Read,
        expires_at: Some(2000), revoked_at: None,
        last_country: Some("CA".into()), last_colo: Some("YVR".into()),
    };
    assert!(matches!(evaluate_token(&tok, Need::Read, 1000, "CA", "YVR"), AuthState::Allowed { new_origin: false, .. }));
    assert!(matches!(evaluate_token(&tok, Need::Read, 1000, "US", "LAX"), AuthState::Allowed { new_origin: true, .. }));
    assert!(matches!(evaluate_token(&tok, Need::Write, 1000, "CA", "YVR"), AuthState::ForbiddenScope { .. }));
    assert!(matches!(evaluate_token(&tok, Need::Read, 3000, "CA", "YVR"), AuthState::Expired { .. }));
    let cfg = StoredToken { scope: TokenScope::Config, ..tok };
    assert!(matches!(evaluate_token(&cfg, Need::ConfigWrite, 1000, "CA", "YVR"), AuthState::Allowed { .. }));
    assert!(matches!(evaluate_token(&cfg, Need::Read, 1000, "CA", "YVR"), AuthState::ForbiddenScope { .. }));
    assert!(matches!(evaluate_token(&cfg, Need::ListConfig, 1000, "CA", "YVR"), AuthState::Allowed { .. }));
}

#[test]
fn schema_admits_config_scope_and_loop_tables() {
    let schema = include_str!("../../schema.sql");
    let mig = include_str!("../../migrations/2026-12-05-loop.sql");
    for sql in [schema, mig] {
        assert!(sql.contains("goal_ladders"));
        assert!(sql.contains("change_markers"));
        assert!(sql.contains("'config'"));
    }
    assert!(include_str!("../../migrations/2026-12-01-scoped-tokens.sql").contains("scope IN ('read', 'write', 'admin')"));
}
