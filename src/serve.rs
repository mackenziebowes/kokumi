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
            Some(a) => a.fetch_request(req).await,
            None => Response::error("Not Found", 404),
        },
        ServeTarget::CollectorOnly => Response::error("Not Found", 404),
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
