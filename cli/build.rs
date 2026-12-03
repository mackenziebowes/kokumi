use std::env;
use std::path::Path;

const WORKER_FILES: &[&str] = &[
    "../build/worker/shim.mjs",
    "../build/index.js",
    "../build/index_bg.wasm",
    "../build/package.json",
];

const ALWAYS_FILES: &[&str] = &["../assets/visit.js", "../schema.sql"];

fn main() {
    println!("cargo:rustc-check-cfg=cfg(kokumi_has_embedded_worker)");
    println!("cargo:rerun-if-env-changed=KOKUMI_REQUIRE_EMBEDDED_WORKER");
    for rel in WORKER_FILES.iter().chain(ALWAYS_FILES.iter()) {
        println!("cargo:rerun-if-changed={rel}");
    }

    let manifest_dir = env::var("CARGO_MANIFEST_DIR").unwrap_or_else(|_| ".".into());
    let base = Path::new(&manifest_dir);
    let missing: Vec<&str> = WORKER_FILES.iter().copied().filter(|rel| !base.join(rel).is_file()).collect();

    if missing.is_empty() {
        println!("cargo:rustc-cfg=kokumi_has_embedded_worker");
    } else if env::var("KOKUMI_REQUIRE_EMBEDDED_WORKER").ok().as_deref() == Some("1") {
        panic!(
            "KOKUMI_REQUIRE_EMBEDDED_WORKER=1 is set, but prebuilt Worker files are missing ({}). Run `worker-build --release` at the repository root first.",
            missing.join(", ")
        );
    }
}
