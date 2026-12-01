use std::process;

use kokumi_cli::adapters::run_cli;

fn main() {
    let args: Vec<String> = std::env::args().skip(1).collect();
    let code = run_cli(&args);
    process::exit(code as i32);
}
