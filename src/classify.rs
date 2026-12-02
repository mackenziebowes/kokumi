//! Pure: request facts in, domain values out. No I/O, no time, no storage.
#[path = "classify/kind.rs"]
mod kind;
#[path = "classify/preview.rs"]
mod preview;
#[path = "classify/referrer.rs"]
mod referrer;

use crate::ranges::{Book, RangeList};
use crate::types::*;
use std::net::IpAddr;

pub use kind::kind_of;
pub use preview::classify_redirect_caller;
pub use referrer::{ref_tag, referrer_host, referrer_path};

/// Which published list proves this product, or none exists.
enum Lists<'a> {
    One(&'a RangeList),
    Many(&'a [RangeList]),
    NonePublished,
}

fn agent_of(ua: &str) -> Option<(Operator, AgentProduct)> {
    let u = ua.to_ascii_lowercase();
    let table: [(&str, Operator, AgentProduct); 12] = [
        ("oai-searchbot", Operator::OpenAi, AgentProduct::OaiSearchBot),
        ("chatgpt-user", Operator::OpenAi, AgentProduct::ChatGptUser),
        ("gptbot", Operator::OpenAi, AgentProduct::GptBot),
        ("claude-searchbot", Operator::Anthropic, AgentProduct::ClaudeSearchBot),
        ("claude-user", Operator::Anthropic, AgentProduct::ClaudeUser),
        ("claudebot", Operator::Anthropic, AgentProduct::ClaudeBot),
        ("perplexity-user", Operator::Perplexity, AgentProduct::PerplexityUser),
        ("perplexitybot", Operator::Perplexity, AgentProduct::PerplexityBot),
        ("bingbot", Operator::Microsoft, AgentProduct::Bingbot),
        ("googlebot", Operator::Google, AgentProduct::Googlebot),
        ("google-read-aloud", Operator::Google, AgentProduct::GoogleUserTriggered),
        ("feedfetcher-google", Operator::Google, AgentProduct::GoogleUserTriggered),
    ];
    table.iter().find(|(needle, _, _)| u.contains(needle)).map(|(_, o, p)| (*o, *p))
}

fn lists_for<'a>(book: &'a Book, product: AgentProduct) -> Lists<'a> {
    match product {
        AgentProduct::GptBot => Lists::One(&book.gptbot),
        AgentProduct::ChatGptUser => Lists::One(&book.chatgpt_user),
        AgentProduct::OaiSearchBot => Lists::One(&book.oai_searchbot),
        AgentProduct::Googlebot => Lists::One(&book.googlebot),
        AgentProduct::GoogleUserTriggered => Lists::Many(&book.google_user_triggered),
        AgentProduct::Bingbot => Lists::One(&book.bingbot),
        AgentProduct::PerplexityBot => Lists::One(&book.perplexitybot),
        AgentProduct::PerplexityUser => Lists::One(&book.perplexity_user),
        AgentProduct::ClaudeUser | AgentProduct::ClaudeSearchBot => Lists::One(&book.anthropic_outbound),
        AgentProduct::ClaudeBot => Lists::NonePublished,
    }
}

fn identity(book: &Book, product: AgentProduct, ip: Option<IpAddr>) -> AgentIdentity {
    let lists = lists_for(book, product);
    let ip = match (ip, &lists) {
        (_, Lists::NonePublished) => return AgentIdentity::Claimed(NotVerified::OperatorPublishesNoRanges),
        (None, _) => return AgentIdentity::Claimed(NotVerified::NoClientIp),
        (Some(ip), _) => ip,
    };
    match lists {
        Lists::One(l) if l.contains(ip) => AgentIdentity::Verified(l.source),
        Lists::One(l) => AgentIdentity::Claimed(NotVerified::OutsideOperatorRanges(l.source)),
        Lists::Many(ls) => match ls.iter().find(|l| l.contains(ip)) {
            Some(l) => AgentIdentity::Verified(l.source),
            None => AgentIdentity::Claimed(NotVerified::OutsideOperatorRanges(ls[0].source)),
        },
        Lists::NonePublished => unreachable!(),
    }
}

pub fn caller(book: &Book, user_agent: Option<&str>, ip: Option<IpAddr>) -> Caller {
    let ua = match user_agent.map(str::trim).filter(|s| !s.is_empty()) {
        None => return Caller::NoUserAgent,
        Some(ua) => ua,
    };
    if let Some((operator, product)) = agent_of(ua) {
        return Caller::Agent { operator, product, identity: identity(book, product, ip) };
    }
    if ua.starts_with("Mozilla/") && (ua.contains("AppleWebKit") || ua.contains("Gecko/") || ua.contains("Firefox/")) {
        Caller::LooksLikeBrowser
    } else {
        Caller::Unrecognised
    }
}

pub fn audience(c: &Caller) -> Audience {
    match c {
        Caller::Agent { identity: AgentIdentity::Verified(_), .. } => Audience::VerifiedAgent,
        Caller::Agent { identity: AgentIdentity::Claimed(_), .. } => Audience::ClaimedAgent,
        Caller::LooksLikeBrowser => Audience::UnconfirmedBrowser,
        Caller::Unrecognised | Caller::NoUserAgent => Audience::Unrecognised,
    }
}
