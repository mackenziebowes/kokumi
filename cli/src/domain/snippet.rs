use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum Platform {
    Html,
    Astro,
    NextJs,
    WordPress,
    Shopify,
    Squarespace,
    Wix,
}

impl Platform {
    pub fn parse(raw: &str) -> Option<Self> {
        match raw.trim().to_ascii_lowercase().as_str() {
            "html" | "static" => Some(Self::Html),
            "astro" => Some(Self::Astro),
            "nextjs" | "next" => Some(Self::NextJs),
            "wordpress" | "wp" => Some(Self::WordPress),
            "shopify" => Some(Self::Shopify),
            "squarespace" => Some(Self::Squarespace),
            "wix" => Some(Self::Wix),
            _ => None,
        }
    }

    pub fn name(self) -> &'static str {
        match self {
            Self::Html => "html",
            Self::Astro => "astro",
            Self::NextJs => "nextjs",
            Self::WordPress => "wordpress",
            Self::Shopify => "shopify",
            Self::Squarespace => "squarespace",
            Self::Wix => "wix",
        }
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
pub struct SnippetPlan {
    pub platform: &'static str,
    pub mode: &'static str,
    pub prod_host: Option<String>,
    pub script_tag: String,
    pub paste_location: &'static str,
    pub progressive_note: &'static str,
}

fn clean_host(raw: &str) -> Option<String> {
    let h = raw.trim().to_ascii_lowercase();
    let h = h.strip_prefix("https://").or_else(|| h.strip_prefix("http://")).unwrap_or(&h);
    let h = h.split('/').next().unwrap_or("").split(':').next().unwrap_or("");
    let h = h.strip_prefix("www.").unwrap_or(h);
    if h.is_empty() { None } else { Some(h.to_string()) }
}

pub fn render_snippet(platform: Platform, endpoint: &str, cloudflare_proxied: bool, prod_host: Option<&str>) -> SnippetPlan {
    let base = endpoint.trim().trim_end_matches('/');
    let host = prod_host.and_then(clean_host);
    let host_attr = host.as_ref().map(|h| format!(" data-prod-host=\"{h}\"")).unwrap_or_default();
    let (mode, raw_tag) = if cloudflare_proxied {
        ("same_origin_edge", format!("<script src=\"/visit.js\"{host_attr} defer></script>"))
    } else {
        ("cors_beacon", format!("<script src=\"{base}/visit.js\" data-endpoint=\"{base}\"{host_attr} defer></script>"))
    };
    let script_tag = match (platform, &host) {
        (Platform::Astro, Some(h)) => format!("{{Astro.url.hostname.replace(/^www\\./, \"\") === \"{h}\" && {raw_tag}}}"),
        _ => raw_tag,
    };
    let paste_location = match platform {
        Platform::Html => "Before </head> in your base HTML template.",
        Platform::Astro => "Inside <head> in src/layouts/Layout.astro.",
        Platform::NextJs => "In app/layout.tsx <head> (or pages/_document.tsx).",
        Platform::WordPress => "Appearance -> Theme File Editor -> header.php before </head>, or Header Scripts plugin.",
        Platform::Shopify => "Online Store -> Themes -> Edit code -> layout/theme.liquid before </head>.",
        Platform::Squarespace => "Website -> Pages -> Website Tools -> Code Injection -> Header.",
        Platform::Wix => "Settings -> Custom Code -> Add Custom Code -> Head -> All pages.",
    };
    SnippetPlan {
        platform: platform.name(),
        mode,
        prod_host: host,
        script_tag,
        paste_location,
        progressive_note: "Cloudflare in front unlocks edge AI counts, .md twins, and llms.txt; pair --prod-host with CANONICAL_HOST in wrangler.jsonc to prevent staging writes.",
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn renders_astro_prod_host_guard() {
        let p = render_snippet(Platform::Astro, "https://timelessphoto.ca", true, Some("https://www.timelessphoto.ca"));
        assert_eq!(p.prod_host.as_deref(), Some("timelessphoto.ca"));
        assert!(p.script_tag.contains("Astro.url.hostname"));
        assert!(p.script_tag.contains("data-prod-host=\"timelessphoto.ca\""));
    }
}
