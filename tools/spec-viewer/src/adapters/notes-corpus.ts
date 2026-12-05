import { buildCorpus, type SpecDoc } from "../domain/corpus.ts"

const rawModules = import.meta.glob("../../../../notes/features/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>

export function loadFeatureCorpus(): SpecDoc[] {
  return buildCorpus(rawModules)
}
