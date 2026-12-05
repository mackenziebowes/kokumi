//! Visitor-written strings leave the API inside an untrusted envelope.
use serde_json::{Value, json};

pub fn untrusted(raw: &str) -> Value {
    let mut out = String::new();
    let mut prev_space = true;
    for ch in raw.chars() {
        let cp = ch as u32;
        if ch.is_control() || (0x200B..=0x200F).contains(&cp) || (0x202A..=0x202E).contains(&cp) {
            continue;
        }
        if ch.is_whitespace() {
            if !prev_space { out.push(' '); }
            prev_space = true;
        } else {
            prev_space = false;
            out.push(ch);
        }
        if out.chars().count() >= 120 { break; }
    }
    json!({"untrusted": out.trim()})
}
