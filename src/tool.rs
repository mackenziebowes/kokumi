//! Tools behind Kokumi (#2117): a request to a tool's route is rate-limited, passed to the tool's Worker over a service
//! binding, answered, and recorded as one tool_events row from what the tool reports in `x-tool-outcome`.
//! The answer returns even if the record fails; the header is removed before the visitor sees the response.
use crate::types::*;
use crate::{classify, db_of, page, s, today};
use serde::Deserialize;
use std::net::IpAddr;
use worker::*;

mod routes;
mod forward;
mod record;

pub use routes::*;
pub use forward::*;
pub use record::*;
