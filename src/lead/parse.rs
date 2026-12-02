//! Pure contact lead payload validation.

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LeadKind {
    Contact,
}

impl LeadKind {
    pub fn parse(raw: &str) -> Option<Self> {
        (raw.trim() == "contact").then_some(Self::Contact)
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::Contact => "contact",
        }
    }
}

#[derive(Clone, Debug, PartialEq, Eq)]
pub struct LeadInput {
    pub kind: LeadKind,
    pub email: String,
    pub message: String,
    pub page: Option<String>,
}

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum LeadError {
    InvalidKind,
    InvalidEmail,
    InvalidMessage,
    BadJson,
}

impl LeadError {
    pub fn parts(self) -> (&'static str, &'static str) {
        match self {
            Self::InvalidKind => ("invalid_kind", "lead kind must be contact"),
            Self::InvalidEmail => ("invalid_email", "valid email address is required"),
            Self::InvalidMessage => ("invalid_message", "message must be 1..=4000 characters"),
            Self::BadJson => ("bad_json", "request body must be a JSON object"),
        }
    }
}

fn valid_email(email: &str) -> bool {
    if email.is_empty() || email.chars().count() > 254 || email.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return false;
    }
    let Some((local, domain)) = email.split_once('@') else {
        return false;
    };
    !local.is_empty()
        && !domain.is_empty()
        && !domain.contains('@')
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
}

pub fn parse_lead(body: &serde_json::Value) -> std::result::Result<LeadInput, LeadError> {
    if !body.is_object() {
        return Err(LeadError::BadJson);
    }
    let kind = body["kind"].as_str().and_then(LeadKind::parse).ok_or(LeadError::InvalidKind)?;
    let email = body["email"].as_str().map(str::trim).unwrap_or("");
    if !valid_email(email) {
        return Err(LeadError::InvalidEmail);
    }
    let message = body["message"].as_str().map(str::trim).unwrap_or("");
    let len = message.chars().count();
    if len == 0 || len > 4000 {
        return Err(LeadError::InvalidMessage);
    }
    let page = body["page"].as_str().map(str::trim).filter(|p| !p.is_empty()).map(|p| p.chars().take(200).collect());
    Ok(LeadInput { kind, email: email.into(), message: message.into(), page })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_lead_payloads() {
        let ok = parse_lead(&serde_json::json!({ "kind": "contact", "email": " ada@example.com ", "message": " Hi ", "page": "/contact" })).unwrap();
        assert_eq!((ok.kind, ok.email.as_str(), ok.message.as_str(), ok.page.as_deref()), (LeadKind::Contact, "ada@example.com", "Hi", Some("/contact")));
        assert_eq!(parse_lead(&serde_json::Value::Null), Err(LeadError::BadJson));
        assert_eq!(parse_lead(&serde_json::json!({ "kind": "waitlist", "email": "a@b.co", "message": "hi" })), Err(LeadError::InvalidKind));
        for bad in ["", "no-at", "a@b", "a@b@c.com", "a b@c.com", "a@.com", "a@b.", &format!("{}@b.co", "x".repeat(250))] {
            assert_eq!(parse_lead(&serde_json::json!({ "kind": "contact", "email": bad, "message": "hi" })), Err(LeadError::InvalidEmail));
        }
        assert_eq!(parse_lead(&serde_json::json!({ "kind": "contact", "email": "a@b.co", "message": "  " })), Err(LeadError::InvalidMessage));
        assert_eq!(parse_lead(&serde_json::json!({ "kind": "contact", "email": "a@b.co", "message": "x".repeat(4001) })), Err(LeadError::InvalidMessage));
    }
}
