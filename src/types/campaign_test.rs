use super::campaign::*;
use super::campaign::contract::{JsonValue, parse_campaign_beacon_value, parse_campaign_hit_row_value, parse_campaign_link_value, parse_redirect_target_value, parse_utm_tuple_value};

#[test]
fn rejects_open_redirects_and_allows_relative_or_allowlisted() {
    let allowed = ["https://mackenziebowes.com", "https://www.example.com/"];
    assert_eq!(
        validate_redirect_target("/posts/launch?tab=1#top", &allowed),
        Ok(RedirectTarget::RelativePath { path: "/posts/launch?tab=1#top".into() })
    );
    assert_eq!(
        validate_redirect_target("https://mackenziebowes.com/devlog?x=1#sec", &allowed),
        Ok(RedirectTarget::AllowlistedOriginUrl { url: "https://mackenziebowes.com/devlog?x=1#sec".into() })
    );
    for bad in [
        "",
        "   ",
        "//evil.com/phish",
        "https://evil.com/phish",
        "javascript:alert(1)",
        "JAVASCRIPT:alert(1)",
        "data:text/html,hi",
        "/ok\r\nSet-Cookie: a=1",
        "/ok\nLocation: //evil.com",
        "https://evil.com@mackenziebowes.com/",
        "relative/no-slash",
        r"/\evil.com",
    ] {
        assert!(validate_redirect_target(bad, &allowed).is_err(), "expected err for {bad:?}");
    }
}

#[test]
fn extracts_bare_pathname_for_campaign_hits_join() {
    let r = RedirectTarget::RelativePath { path: "/posts/launch?tab=1#top".into() };
    assert_eq!(r.bare_pathname(), "/posts/launch");
    let o = RedirectTarget::AllowlistedOriginUrl { url: "https://mackenziebowes.com/go-guide?a=1#h".into() };
    assert_eq!(o.bare_pathname(), "/go-guide");
    let root = RedirectTarget::AllowlistedOriginUrl { url: "https://mackenziebowes.com?a=1".into() };
    assert_eq!(root.bare_pathname(), "/");
}

#[test]
fn normalizes_utms_and_segments_within_bounds() {
    assert_eq!(normalize_segment(" X "), Some("x".into()));
    assert_eq!(normalize_segment("launch_thread-1"), Some("launch_thread-1".into()));
    assert_eq!(normalize_segment("bad/slug"), None);
    assert_eq!(normalize_segment(&"a".repeat(41)), None);
    assert_eq!(parse_link_key("X/Launch-1"), Some(("x".into(), "launch-1".into())));
    assert_eq!(parse_link_key("x/a/b"), None);

    let utm = normalize_utm_value("  Launch Thread! 2026.12_v1  ");
    assert_eq!(utm, "launch-thread-2026.12_v1");
    assert_eq!(normalize_utm_value(&"z".repeat(60)).len(), 40);
}

#[test]
fn executes_all_platonic_golden_vectors_and_checks_schema_parity() {
    let raw = include_str!("../../contracts/generated/campaigns/vectors/golden.json");
    let JsonValue::Object(root) = JsonValue::parse(raw).expect("valid golden json") else { panic!("object") };
    let JsonValue::Array(cases) = &root.iter().find(|(k, _)| k == "cases").expect("cases").1 else { panic!("array") };
    assert!(!cases.is_empty());
    for c in cases {
        let JsonValue::Object(obj) = c else { panic!("case obj") };
        let get = |k: &str| &obj.iter().find(|(a, _)| a == k).expect(k).1;
        let JsonValue::Str(target) = get("target") else { panic!("target") };
        let JsonValue::Str(name) = get("name") else { panic!("name") };
        let JsonValue::Bool(valid) = get("valid") else { panic!("valid") };
        let input = get("input");
        let res = match target.as_str() {
            "RedirectTarget" => parse_redirect_target_value(input, "$").map(|_| ()),
            "UtmTuple" => parse_utm_tuple_value(input, "$").map(|_| ()),
            "CampaignLink" => parse_campaign_link_value(input, "$").map(|_| ()),
            "CampaignHitRow" => parse_campaign_hit_row_value(input, "$").map(|_| ()),
            "CampaignBeacon" => parse_campaign_beacon_value(input, "$").map(|_| ()),
            other => panic!("unexpected target {other}"),
        };
        assert_eq!(res.is_ok(), *valid, "case {target}/{name} failed: {res:?}");
        if !valid && let JsonValue::Str(ef) = get("error_field") {
            assert_eq!(res.unwrap_err().field, ef.as_str(), "case {target}/{name} field");
        }
    }

    let schema = include_str!("../../schema.sql");
    let mig = include_str!("../../migrations/2026-12-02-campaigns.sql");
    for sql in [schema, mig] {
        assert!(sql.contains("CREATE TABLE IF NOT EXISTS campaign_links"));
        assert!(sql.contains("CREATE TABLE IF NOT EXISTS campaign_hits"));
        assert!(sql.contains("PRIMARY KEY (day, path, link_key, utm_source, utm_medium, utm_campaign, utm_content)"));
    }
}
