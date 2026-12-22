//! Target selection and forwarding for unmatched requests (`Projects`, `Upstream`, `Assets`, `CollectorOnly`).
use worker::*;

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum ServeTarget {
    Projects,
    Upstream,
    Assets,
    CollectorOnly,
}

pub fn is_projects(path: &str) -> bool {
    path == "/projects" || path.starts_with("/projects/")
}

pub fn select_target(
    path: &str,
    method_is_get: bool,
    has_projects: bool,
    has_upstream: bool,
    has_assets: bool,
) -> ServeTarget {
    if is_projects(path) && method_is_get && has_projects {
        ServeTarget::Projects
    } else if has_upstream {
        ServeTarget::Upstream
    } else if has_assets {
        ServeTarget::Assets
    } else {
        ServeTarget::CollectorOnly
    }
}

pub async fn forward(req: Request, env: &Env, path: &str) -> Result<Response> {
    let is_get = req.method() == Method::Get;
    let projects = env.service("PROJECTS").ok();
    let upstream = env.service("UPSTREAM").ok();
    let assets = env.assets("ASSETS").ok();
    match select_target(path, is_get, projects.is_some(), upstream.is_some(), assets.is_some()) {
        ServeTarget::Projects => {
            if let Some(svc) = projects
                && let Ok(copy) = req.clone()
                && let Ok(resp) = svc.fetch_request(copy).await
            {
                return Ok(resp);
            }
            if let Some(svc) = upstream {
                return svc.fetch_request(req).await;
            }
            match assets {
                Some(a) => a.fetch_request(req).await,
                None => Response::error("Not Found", 404),
            }
        }
        ServeTarget::Upstream => match upstream {
            Some(svc) => svc.fetch_request(req).await,
            None => Response::error("Not Found", 404),
        },
        ServeTarget::Assets => match assets {
            Some(a) => {
                let range = if is_get { req.headers().get("Range").ok().flatten() } else { None };
                let resp = a.fetch_request(req).await?;
                cut(resp, range.as_deref()).await
            }
            None => Response::error("Not Found", 404),
        },
        ServeTarget::CollectorOnly => Response::error("Not Found", 404),
    }
}

/// An asset answer with its range cut out, when a GET asked for one and the asset layer sent the whole file.
async fn cut(mut resp: Response, range: Option<&str>) -> Result<Response> {
    use crate::byte_range::{Want, want};
    if resp.status_code() != 200 {
        return Ok(resp);
    }
    let headers = resp.headers().clone();
    headers.set("Accept-Ranges", "bytes")?;
    if range.is_none() {
        return Ok(resp.with_headers(headers));
    }
    let body = resp.bytes().await?;
    let len = body.len() as u64;
    match want(range, len) {
        Want::Whole => Ok(Response::from_bytes(body)?.with_headers(headers)),
        Want::Unsatisfiable => {
            headers.set("Content-Range", &format!("bytes */{len}"))?;
            headers.delete("Content-Length")?;
            Ok(Response::empty()?.with_status(416).with_headers(headers))
        }
        Want::Part { start, end } => {
            headers.set("Content-Range", &format!("bytes {start}-{end}/{len}"))?;
            headers.set("Content-Length", &(end - start + 1).to_string())?;
            let part = body[start as usize..=end as usize].to_vec();
            Ok(Response::from_bytes(part)?.with_status(206).with_headers(headers))
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn selects_expected_serve_target() {
        assert_eq!(select_target("/projects", true, true, true, true), ServeTarget::Projects);
        assert_eq!(select_target("/projects/x", false, true, true, true), ServeTarget::Upstream);
        assert_eq!(select_target("/api/contact", false, false, true, true), ServeTarget::Upstream);
        assert_eq!(select_target("/about", true, false, false, true), ServeTarget::Assets);
        assert_eq!(select_target("/about", true, false, false, false), ServeTarget::CollectorOnly);
    }
}
