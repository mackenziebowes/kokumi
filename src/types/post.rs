#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum PostLabel {
    Post,
    Product,
    Offer,
}
impl PostLabel {
    pub fn name(self) -> &'static str {
        match self {
            PostLabel::Post => "post",
            PostLabel::Product => "product",
            PostLabel::Offer => "offer",
        }
    }
    fn parse(v: &serde_json::Value) -> Option<Self> {
        match v.as_str()? {
            "post" => Some(Self::Post),
            "product" => Some(Self::Product),
            "offer" => Some(Self::Offer),
            _ => None,
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct PostRecord {
    pub title: Option<String>,
    pub published_at: Option<String>,
    pub label: Option<PostLabel>,
}

pub const UPSERT_POST: &str = "INSERT INTO posts (path, title, published_at, label) VALUES (?1,?2,?3,?4) \
ON CONFLICT (path) DO UPDATE SET title = COALESCE(excluded.title, posts.title), \
published_at = COALESCE(excluded.published_at, posts.published_at), \
label = COALESCE(excluded.label, posts.label)";

impl PostRecord {
    /// `label` or `publishedAt` makes a post. Neither is read from the path. Title is kept when sent with one of those.
    pub fn from_beacon(body: &serde_json::Value) -> Option<Self> {
        let label = PostLabel::parse(&body["label"]);
        let published_at = published_at(&body["publishedAt"]);
        if label.is_none() && published_at.is_none() { return None; }
        Some(Self { title: title_of(&body["title"]), published_at, label })
    }
}

fn title_of(v: &serde_json::Value) -> Option<String> {
    let text = v.as_str()?.trim();
    if text.is_empty() { None } else { Some(text.chars().take(200).collect()) }
}

fn published_at(v: &serde_json::Value) -> Option<String> {
    let raw = v.as_str()?.trim();
    let b = raw.as_bytes();
    if !(20..=40).contains(&b.len()) { return None; }
    if [(4, b'-'), (7, b'-'), (10, b'T'), (13, b':'), (16, b':')].iter().any(|(i, c)| b.get(*i) != Some(c)) { return None; }
    if !b[..19].iter().enumerate().all(|(i, c)| matches!(i, 4 | 7 | 10 | 13 | 16) || c.is_ascii_digit()) { return None; }
    let zone = if b[19] == b'.' { b.iter().skip(20).position(|c| !c.is_ascii_digit()).map(|n| &raw[20 + n..]) } else { Some(&raw[19..]) };
    match zone {
        Some("Z") => Some(raw.to_string()),
        Some(z) if offset_ok(z) => Some(raw.to_string()),
        _ => None,
    }
}

fn offset_ok(z: &str) -> bool {
    let b = z.as_bytes();
    b.len() == 6 && matches!(b[0], b'+' | b'-') && b[3] == b':' && b[1..3].iter().chain(&b[4..6]).all(u8::is_ascii_digit)
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn a_beacon_with_nothing_stays_a_page() {
        for body in [
            json!({}),
            json!({"path": "/offers/ai-setup-sprint", "ref": "", "title": "AI setup sprint"}),
            json!({"label": "page"}),
            json!({"label": "/offers"}),
            json!({"label": "Post"}),
            json!({"publishedAt": "2026-11-18"}),
            json!({"publishedAt": 1_763_000_000_000_i64}),
        ] {
            assert_eq!(PostRecord::from_beacon(&body), None, "{body}");
        }
    }

    #[test]
    fn label_and_time_come_only_from_those_fields() {
        let full = PostRecord::from_beacon(&json!({
            "path": "/offers/ai-setup-sprint",
            "label": "offer",
            "publishedAt": "2026-11-19T18:30:00.000Z",
            "title": "AI setup sprint",
        })).unwrap();
        assert_eq!(full.label, Some(PostLabel::Offer));
        assert_eq!(full.published_at.as_deref(), Some("2026-11-19T18:30:00.000Z"));
        assert_eq!(full.title.as_deref(), Some("AI setup sprint"));
        let label_only = PostRecord::from_beacon(&json!({"path": "/research/beacon-health", "label": "post"})).unwrap();
        assert_eq!((label_only.label, label_only.published_at, label_only.title), (Some(PostLabel::Post), None, None));
        let timed = PostRecord::from_beacon(&json!({"publishedAt": "2026-11-18T16:00:00Z"})).unwrap();
        assert_eq!(timed.published_at.as_deref(), Some("2026-11-18T16:00:00Z"));
        assert_eq!(timed.label, None);
        assert_eq!(PostRecord::from_beacon(&json!({"publishedAt": "2026-11-16T20:00:00-08:00"})).unwrap().label, None);
    }

    #[test]
    fn the_row_is_not_a_view() {
        let schema = include_str!("../../schema.sql");
        assert!(schema.contains("CREATE TABLE IF NOT EXISTS posts"));
        assert!(schema.contains("label IN ('post', 'product', 'offer')"));
        assert!(include_str!("../../migrations/2026-11-30-posts.sql").contains("CREATE TABLE IF NOT EXISTS posts"));
        assert!(!UPSERT_POST.contains("views") && !UPSERT_POST.contains("visits") && !UPSERT_POST.contains("hits"));
        assert!(UPSERT_POST.contains("COALESCE(excluded.published_at, posts.published_at)"));
    }
}
