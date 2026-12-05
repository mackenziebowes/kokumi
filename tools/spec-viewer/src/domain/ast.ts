export type AstNode =
  | { id: string; kind: "heading"; depth: 1 | 2 | 3; text: string; trail: string[] }
  | { id: string; kind: "paragraph"; text: string; trail: string[] }
  | { id: string; kind: "list-item"; ordered: boolean; marker: string; text: string; trail: string[] }
  | { id: string; kind: "code"; lang: string; code: string; trail: string[] }
  | { id: string; kind: "quote"; text: string; trail: string[] }

function trailSnapshot(levels: string[]): string[] {
  return levels.filter((entry) => entry.length > 0)
}

export function parseMarkdownAst(docId: string, markdown: string): AstNode[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n")
  const nodes: AstNode[] = []
  const levels: string[] = ["", "", ""]
  let index = 0

  const nextId = () => `${docId}:${nodes.length}`

  while (index < lines.length) {
    const raw = lines[index] ?? ""
    const trimmed = raw.trim()

    if (trimmed === "" || /^---+$/.test(trimmed)) {
      index += 1
      continue
    }

    const fence = /^```(.*)$/.exec(trimmed)
    if (fence) {
      const lang = (fence[1] ?? "").trim()
      const codeLines: string[] = []
      index += 1
      while (index < lines.length && !(lines[index] ?? "").trim().startsWith("```")) {
        codeLines.push(lines[index] ?? "")
        index += 1
      }
      index += 1
      nodes.push({
        id: nextId(),
        kind: "code",
        lang,
        code: codeLines.join("\n"),
        trail: trailSnapshot(levels),
      })
      continue
    }

    const heading = /^(#{1,3})\s+(.+)$/.exec(trimmed)
    if (heading) {
      const depth = heading[1].length as 1 | 2 | 3
      const text = heading[2].trim()
      levels[depth - 1] = text
      for (let d = depth; d < 3; d += 1) {
        levels[d] = ""
      }
      nodes.push({
        id: nextId(),
        kind: "heading",
        depth,
        text,
        trail: trailSnapshot(levels).slice(0, -1),
      })
      index += 1
      continue
    }

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = []
      while (index < lines.length && (lines[index] ?? "").trim().startsWith(">")) {
        quoteLines.push((lines[index] ?? "").trim().replace(/^>\s?/, ""))
        index += 1
      }
      nodes.push({
        id: nextId(),
        kind: "quote",
        text: quoteLines.join(" "),
        trail: trailSnapshot(levels),
      })
      continue
    }

    const listMatch = /^\s*([-*]|\d+\.)\s+(.+)$/.exec(raw)
    if (listMatch) {
      const marker = listMatch[1]
      const ordered = /^\d+\.$/.test(marker)
      const parts = [listMatch[2].trim()]
      index += 1
      while (index < lines.length) {
        const nextLine = lines[index] ?? ""
        const nextTrim = nextLine.trim()
        if (
          nextTrim === "" ||
          /^(#{1,3})\s+/.test(nextTrim) ||
          nextTrim.startsWith("```") ||
          nextTrim.startsWith(">") ||
          /^---+$/.test(nextTrim) ||
          /^\s*([-*]|\d+\.)\s+/.test(nextLine)
        ) {
          break
        }
        parts.push(nextTrim)
        index += 1
      }
      nodes.push({
        id: nextId(),
        kind: "list-item",
        ordered,
        marker,
        text: parts.join(" "),
        trail: trailSnapshot(levels),
      })
      continue
    }

    const paraLines: string[] = []
    while (index < lines.length) {
      const nextLine = lines[index] ?? ""
      const nextTrim = nextLine.trim()
      if (
        nextTrim === "" ||
        /^(#{1,3})\s+/.test(nextTrim) ||
        nextTrim.startsWith("```") ||
        nextTrim.startsWith(">") ||
        /^---+$/.test(nextTrim) ||
        /^\s*([-*]|\d+\.)\s+/.test(nextLine)
      ) {
        break
      }
      paraLines.push(nextTrim)
      index += 1
    }
    nodes.push({
      id: nextId(),
      kind: "paragraph",
      text: paraLines.join(" "),
      trail: trailSnapshot(levels),
    })
  }

  return nodes
}
