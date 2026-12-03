use super::*;
use crate::types::Audience;

#[test]
fn extracts_tail_ai_hits_server_goals_and_skips_kokumi_routes() {
    let b = Book::build();
    let ai = TailEventItem {
        event: Some(TailFetchEvent {
            request: Some(TailRequest {
                url: "https://timelessphoto.ca/privacy.md?utm_source=chatgpt.com".into(),
                method: "GET".into(),
                headers: HashMap::from([
                    ("cf-connecting-ip".into(), "132.196.86.1".into()),
                    ("user-agent".into(), "GPTBot/1.0".into()),
                ]),
            }),
            response: Some(TailResponse { status: 200, headers: HashMap::new() }),
        }),
    };
    let (hit, goal) = extract_tail(&ai, "2026-12-02", &b, Some("timelessphoto.ca"));
    assert_eq!(hit.as_ref().map(|h| h.audience), Some(Audience::VerifiedAgent));
    assert!(goal.is_none());

    let post = TailEventItem {
        event: Some(TailFetchEvent {
            request: Some(TailRequest {
                url: "https://timelessphoto.ca/api/contact".into(),
                method: "POST".into(),
                headers: HashMap::new(),
            }),
            response: Some(TailResponse {
                status: 303,
                headers: HashMap::from([("X-Kokumi-Goal".into(), "contact_submitted".into())]),
            }),
        }),
    };
    let (hit2, goal2) = extract_tail(&post, "2026-12-02", &b, Some("timelessphoto.ca"));
    assert!(hit2.is_none());
    assert_eq!(goal2, Some(("/api/contact".into(), vec!["contact_submitted".into()])));
    assert!(is_kokumi_route("/api/hit"));
    assert!(is_kokumi_route("/go/x/launch"));
    assert!(!is_kokumi_route("/privacy.md"));
}
