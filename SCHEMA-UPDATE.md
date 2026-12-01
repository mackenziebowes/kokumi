# Handling Umami / Plausible Export Schema Drift

Umami and Plausible occasionally rename columns or change CSV/JSON export shapes between versions.
Kokumi keeps importer parsing simple and transparent so you or your coding agent can adapt in minutes.

## Canonical Import Contract

`POST /api/v1/import` expects a JSON payload of up to 500 normalized rows per batch:

```json
{
  "source": "umami",
  "rows": [
    {
      "day": "2026-11-29",
      "path": "/pricing",
      "ref_tag": "",
      "referrer_host": "google.com",
      "n": 42
    }
  ]
}
```

Field rules (enforced by `src/write/import.rs`):
- `source`: `"umami"` or `"plausible"`
- `day`: `YYYY-MM-DD` UTC calendar day
- `path`: starts with `/`, max 200 chars (strip query strings and fragments before sending)
- `ref_tag`: optional campaign/ref tag (max 64 chars, defaults to `""`)
- `referrer_host`: optional normalized host without `www.` (max 120 chars, defaults to `""`)
- `n`: positive integer view/visit count (`n > 0`)

## Fixing Drift With Your Agent

1. Inspect the first 5 lines of your failing export CSV/JSON file.
2. Open `cli/src/domain/import.rs` and update the column aliases or JSON field mapping for Umami or Plausible so every row emits `{ day, path, ref_tag, referrer_host, n }`.
3. Add a regression fixture test in `cli/src/domain/import.rs` (or `cli/tests/`) matching the new export header/shape.
4. Keep every modified Rust file under 5,000 characters:
   ```sh
   cargo test --manifest-path cli/Cargo.toml --offline
   bun tools/file-size.ts
   ```
5. Open a pull request against the Kokumi repository with your updated parser and fixture so everyone on the newer Umami/Plausible release gets the fix too.
