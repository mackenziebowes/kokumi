import { parseMarkdownAst, type AstNode } from "./ast.ts"

export type DocKind = "jbtd" | "ladders"

export type SpecDoc = {
  id: string
  slug: string
  title: string
  docKind: DocKind
  fileName: string
  nodes: AstNode[]
}

function titleFromAst(slug: string, docKind: DocKind, nodes: AstNode[]): string {
  const h1 = nodes.find((node) => node.kind === "heading" && node.depth === 1)
  if (h1 && h1.kind === "heading") {
    return h1.text
      .replace(/^Fractal JTBD-Grid:\s*/i, "")
      .replace(/^The Ladder Results:\s*/i, "")
      .trim()
  }
  return `${slug} (${docKind})`
}

export function buildCorpus(entries: Record<string, string>): SpecDoc[] {
  const docs: SpecDoc[] = []

  for (const [path, markdown] of Object.entries(entries)) {
    const fileName = path.split("/").pop() ?? path
    const match = /^(.+)-(jbtd|ladders)\.md$/i.exec(fileName)
    if (!match) continue

    const slug = match[1]
    const docKind = match[2].toLowerCase() as DocKind
    const id = `${slug}-${docKind}`
    const nodes = parseMarkdownAst(id, markdown)
    const title = titleFromAst(slug, docKind, nodes)

    docs.push({ id, slug, title, docKind, fileName, nodes })
  }

  return docs.sort((a, b) => {
    const bySlug = a.slug.localeCompare(b.slug)
    if (bySlug !== 0) return bySlug
    if (a.docKind === b.docKind) return 0
    return a.docKind === "jbtd" ? -1 : 1
  })
}
