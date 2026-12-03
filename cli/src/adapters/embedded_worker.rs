use std::fs;
use std::path::PathBuf;
use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

pub const VISIT_JS: &[u8] = include_bytes!("../../../assets/visit.js");
pub const SCHEMA_SQL: &str = include_str!("../../../schema.sql");

#[cfg(kokumi_has_embedded_worker)]
const SHIM_MJS: &[u8] = include_bytes!("../../../build/worker/shim.mjs");
#[cfg(kokumi_has_embedded_worker)]
const INDEX_JS: &[u8] = include_bytes!("../../../build/index.js");
#[cfg(kokumi_has_embedded_worker)]
const INDEX_WASM: &[u8] = include_bytes!("../../../build/index_bg.wasm");
#[cfg(kokumi_has_embedded_worker)]
const PACKAGE_JSON: &[u8] = include_bytes!("../../../build/package.json");

static NEXT_SEQ: AtomicU64 = AtomicU64::new(0);

/// Returns `true` when the CLI binary was compiled with the prebuilt Worker WASM bundle.
pub fn has_embedded_worker() -> bool {
    cfg!(kokumi_has_embedded_worker)
}

fn unique_suffix() -> String {
    let nanos = SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_nanos()).unwrap_or(0);
    let seq = NEXT_SEQ.fetch_add(1, Ordering::Relaxed);
    format!("{}-{nanos}-{seq}", std::process::id())
}

/// Temporary staged Worker directory unpacked from embedded bytes, removed on drop.
pub struct StagedBundle {
    pub dir: PathBuf,
}

impl StagedBundle {
    /// Materialize the embedded Worker bundle, `assets/visit.js`, `schema.sql`, and `wrangler.json`.
    pub fn create(staged_wrangler_json: &str) -> Result<Self, String> {
        #[cfg(not(kokumi_has_embedded_worker))]
        {
            let _ = staged_wrangler_json;
            Err("This kokumi binary has no embedded Worker bundle; run `worker-build --release` and rebuild the CLI.".into())
        }
        #[cfg(kokumi_has_embedded_worker)]
        {
            let dir = std::env::temp_dir().join(format!("kokumi-deploy-{}", unique_suffix()));
            let guard = Self { dir };
            let build_dir = guard.dir.join("build");
            let worker_dir = build_dir.join("worker");
            let assets_dir = guard.dir.join("assets");
            fs::create_dir_all(&worker_dir).map_err(|e| format!("failed to create {}: {e}", worker_dir.display()))?;
            fs::create_dir_all(&assets_dir).map_err(|e| format!("failed to create {}: {e}", assets_dir.display()))?;

            let files: &[(&PathBuf, &str, &[u8])] = &[
                (&guard.dir, "wrangler.json", staged_wrangler_json.as_bytes()),
                (&guard.dir, "schema.sql", SCHEMA_SQL.as_bytes()),
                (&assets_dir, "visit.js", VISIT_JS),
                (&worker_dir, "shim.mjs", SHIM_MJS),
                (&build_dir, "index.js", INDEX_JS),
                (&build_dir, "index_bg.wasm", INDEX_WASM),
                (&build_dir, "package.json", PACKAGE_JSON),
            ];
            for (parent, name, bytes) in files {
                let p = parent.join(name);
                fs::write(&p, bytes).map_err(|e| format!("failed to write {}: {e}", p.display()))?;
            }
            Ok(guard)
        }
    }
}

impl Drop for StagedBundle {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.dir);
    }
}

/// Temporary `schema.sql` file unpacked from embedded SQL, removed on drop.
pub struct StagedSchemaFile {
    pub path: PathBuf,
}

impl StagedSchemaFile {
    pub fn create() -> Result<Self, String> {
        let path = std::env::temp_dir().join(format!("kokumi-schema-{}.sql", unique_suffix()));
        fs::write(&path, SCHEMA_SQL).map_err(|e| format!("failed to write {}: {e}", path.display()))?;
        Ok(Self { path })
    }
}

impl Drop for StagedSchemaFile {
    fn drop(&mut self) {
        let _ = fs::remove_file(&self.path);
    }
}
