pub fn ref_tag(raw: &str) -> String {
    // dots become dashes, so utm_source=chatgpt.com is kept as "chatgpt-com"
    let r = raw.to_ascii_lowercase().replace('.', "-");
    let ok = !r.is_empty() && r.len() <= 40 && r.chars().next().is_some_and(|c| c.is_ascii_alphanumeric())
        && r.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '-');
    if ok { r } else { String::new() }
}

/// The path of a Referer on our own site (with or without www.): no host, no query, no fragment, at most 200
/// characters and only printable ASCII; empty for any other site or anything unreadable.
pub fn referrer_path(referer: &str, own_hosts: &[&str]) -> String {
    let rest = referer.split_once("://").map(|(_, r)| r).unwrap_or("");
    // the host ends at the first '/', '?' or '#'; a Referer of just https://host (or https://host?x) is the home page
    let end = rest.find(['/', '?', '#']).unwrap_or(rest.len());
    let (host_port, tail) = rest.split_at(end);
    let host = host_port.split(':').next().unwrap_or("").to_ascii_lowercase();
    let host = host.strip_prefix("www.").unwrap_or(&host);
    if host.is_empty() || !own_hosts.contains(&host) {
        return String::new();
    }
    let tail = if tail.starts_with('/') { tail } else { "/" };
    let path: String = tail.split(['?', '#']).next().unwrap_or("").chars().take(200).collect();
    if path.starts_with('/') && path.chars().all(|c| c.is_ascii_graphic()) { path } else { String::new() }
}

/// Host of the Referer header, without "www.", and empty for our own site or anything unreadable.
pub fn referrer_host(referer: &str, own_hosts: &[&str]) -> String {
    let rest = referer.split_once("://").map(|(_, r)| r).unwrap_or("");
    let host = rest.split(['/', '?', '#']).next().unwrap_or("").split(':').next().unwrap_or("").to_ascii_lowercase();
    let host = host.strip_prefix("www.").unwrap_or(&host).to_string();
    let valid = !host.is_empty() && host.len() <= 100 && host.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '-');
    if valid && !own_hosts.contains(&host.as_str()) { host } else { String::new() }
}
