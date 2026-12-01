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
    pub script_tag: String,
    pub paste_location: &'static str,
    pub progressive_note: &'static str,
}

pub fn render_snippet(platform: Platform, endpoint: &str, cloudflare_proxied: bool) -> SnippetPlan {
    let base = endpoint.trim().trim_end_matches('/');
    let (mode, script_tag) = if cloudflare_proxied {
        ("same_origin_edge", "<script src=\"/visit.js\" defer></script>".into())
    } else {
        ("cors_beacon", format!("<script src=\"{base}/visit.js\" data-endpoint=\"{base}\" defer></script>"))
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
        script_tag,
        paste_location,
        progressive_note: "Cloudflare in front unlocks edge AI crawler counts, .md twins, and llms.txt; external CMS mode captures browser beacons over CORS.",
    }
}
