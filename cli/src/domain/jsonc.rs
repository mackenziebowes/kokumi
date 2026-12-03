#[derive(Clone, Copy, PartialEq, Eq)]
enum ScanState { Normal, InString, InStringEscape, LineComment, BlockComment }

/// Strip `//` and `/* */` comments and trailing commas from JSONC while keeping strings intact.
pub fn strip_jsonc(input: &str) -> String {
    let chars: Vec<char> = input.chars().collect();
    let mut no_comments = String::with_capacity(input.len());
    let (mut i, mut state) = (0, ScanState::Normal);
    while i < chars.len() {
        let (c, next) = (chars[i], chars.get(i + 1).copied());
        match state {
            ScanState::Normal => match (c, next) {
                ('"', _) => { no_comments.push(c); state = ScanState::InString; }
                ('/', Some('/')) => { state = ScanState::LineComment; i += 2; continue; }
                ('/', Some('*')) => { state = ScanState::BlockComment; i += 2; continue; }
                _ => no_comments.push(c),
            },
            ScanState::InString => {
                no_comments.push(c);
                state = if c == '\\' { ScanState::InStringEscape } else if c == '"' { ScanState::Normal } else { ScanState::InString };
            }
            ScanState::InStringEscape => { no_comments.push(c); state = ScanState::InString; }
            ScanState::LineComment => if c == '\n' { no_comments.push('\n'); state = ScanState::Normal; },
            ScanState::BlockComment => match (c, next) {
                ('*', Some('/')) => { state = ScanState::Normal; i += 2; continue; }
                ('\n', _) => no_comments.push('\n'),
                _ => {}
            },
        }
        i += 1;
    }
    strip_trailing_commas(&no_comments)
}

fn strip_trailing_commas(input: &str) -> String {
    let chars: Vec<char> = input.chars().collect();
    let mut out = String::with_capacity(input.len());
    let mut state = ScanState::Normal;
    for (i, &c) in chars.iter().enumerate() {
        match state {
            ScanState::InString => {
                out.push(c);
                state = if c == '\\' { ScanState::InStringEscape } else if c == '"' { ScanState::Normal } else { ScanState::InString };
            }
            ScanState::InStringEscape => { out.push(c); state = ScanState::InString; }
            ScanState::Normal if c == '"' => { out.push(c); state = ScanState::InString; }
            ScanState::Normal if c == ',' => {
                let next_non_ws = chars[i + 1..].iter().copied().find(|ch| !ch.is_ascii_whitespace());
                if !matches!(next_non_ws, Some('}' | ']')) { out.push(c); }
            }
            _ => out.push(c),
        }
    }
    out
}

pub fn parse_jsonc(input: &str) -> Result<serde_json::Value, String> {
    serde_json::from_str(&strip_jsonc(input)).map_err(|e| format!("invalid wrangler jsonc: {e}"))
}
