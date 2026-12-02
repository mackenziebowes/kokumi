use worker::*;

pub(crate) fn cors_headers(req: &Request, env: &Env) -> Result<Headers> {
    let h = Headers::new();
    let allow_all = env.var("ALLOWED_ORIGINS").ok().map(|v| v.to_string()).unwrap_or_default();
    if allow_all.trim().is_empty() {
        h.set("access-control-allow-origin", "*")?;
    } else if let Ok(Some(origin)) = req.headers().get("origin")
        && allow_all.split(',').map(str::trim).any(|o| o == origin)
    {
        h.set("access-control-allow-origin", &origin)?;
        h.set("vary", "Origin")?;
    }
    h.set("access-control-allow-methods", "POST, OPTIONS")?;
    h.set("access-control-allow-headers", "Content-Type")?;
    Ok(h)
}
