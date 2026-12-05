import type { PersistedProgress } from "../domain/viewer-state.ts"

const STORAGE_KEY = "kokumi.spec-viewer.v1"

export function readProgress(): PersistedProgress {
  try {
    const raw = globalThis.localStorage?.getItem(STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object") return {}
    return parsed as PersistedProgress
  } catch {
    return {}
  }
}

export function writeProgress(data: PersistedProgress): void {
  try {
    globalThis.localStorage?.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Ignore storage failures in restricted environments.
  }
}
