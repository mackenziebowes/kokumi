use crate::types::PageKind;

/// A counted request is a page, a markdown twin or llms.txt; anything else (images, fonts, scripts) is not counted.
pub fn kind_of(path: &str) -> Option<PageKind> {
    if path == "/llms.txt" || path == "/llms-full.txt" {
        return Some(PageKind::LlmsTxt);
    }
    let last = path.rsplit('/').next().unwrap_or("");
    if last.ends_with(".md") {
        return Some(PageKind::MarkdownTwin);
    }
    if last.is_empty() || last.ends_with(".html") || !last.contains('.') {
        return Some(PageKind::Page);
    }
    None
}
