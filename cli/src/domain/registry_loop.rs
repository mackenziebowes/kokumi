use crate::domain::registry::{ArgSpec, CommandSpec};

fn arg(name: &'static str, description: &'static str, required: bool) -> ArgSpec {
    ArgSpec { name, description, required }
}

fn cmd(name: &'static str, summary: &'static str, when_to_use: &'static str, output_shape: &'static str, args: Vec<ArgSpec>) -> CommandSpec {
    CommandSpec { name, status: "live", summary, when_to_use, output_shape, args }
}

pub fn loop_commands() -> Vec<CommandSpec> {
    vec![
        cmd("reading", "Per-page p50 and p75 visible time and scroll.", "Checking whether a page was actually read.", "ReadingReport", vec![
            arg("--since yesterday|7d|YYYY-MM-DD", "Lookback. Default 14d.", false),
            arg("--path <path>", "One page.", false),
            arg("--site <name>", "Target site.", false),
        ]),
        cmd("ladder", "Step counts and step-to-step conversion for one ladder.", "Reading the hire page or any declared ladder.", "LadderReport", vec![
            arg("<name>", "Ladder name.", true),
            arg("--since yesterday|7d|YYYY-MM-DD", "Lookback. Default 14d.", false),
            arg("--grain day|hour", "Bucket. Default day.", false),
            arg("--site <name>", "Target site.", false),
        ]),
        cmd("since", "Compare leading signals and ladder steps after a marker with the same span before it.", "Judging one change.", "SinceVerdict", vec![
            arg("<marker>", "Marker id from `kokumi mark`.", true),
            arg("--ladder <name>", "Ladder to compare.", false),
            arg("--site <name>", "Target site.", false),
        ]),
        cmd("mark", "Record a timestamped change.", "After a deploy or copy change.", "SuccessEnvelope<Marker>", vec![
            arg("<note>", "What changed. 1..=160 characters.", true),
            arg("--path <path>", "Optional page scope for the verdict.", false),
            arg("--local", "Mint a missing config token into the local dev database.", false),
            arg("--dry-run", "Preview the marker.", false),
        ]),
        cmd("mark list", "List change markers.", "Choosing an id for `kokumi since`.", "MarkerList", vec![
            arg("--site <name>", "Target site.", false),
        ]),
        cmd("token add", "Create a read, config, or write token and print it once.", "Bootstrapping a site or handing the analytics agent a config token.", "TokenMint", vec![
            arg("--scope read|config|write|admin", "Token scope.", true),
            arg("--label <text>", "Label stored beside the hash.", true),
            arg("--expires 30d|12h|45m", "Optional lifetime.", false),
            arg("--local", "Write the hash into the local dev database.", false),
            arg("--site <name>", "Which local site config stores the bearer.", false),
            arg("--dry-run", "Show the plan without writing D1.", false),
        ]),
        cmd("token list", "List token ids, scopes, labels, and expiry. Never prints a secret.", "Seeing what can still call the API.", "TokenList", vec![
            arg("--local", "Read the local dev database.", false),
        ]),
        cmd("token revoke", "Revoke a token by id.", "Retiring a write token or a lost bearer.", "TokenRevoke", vec![
            arg("<id>", "token_id from `kokumi token list`.", true),
            arg("--local", "Update the local dev database.", false),
            arg("--dry-run", "Preview the revoke.", false),
        ]),
    ]
}
