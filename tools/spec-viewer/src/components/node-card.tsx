import type { AstNode } from "../domain/ast.ts"
import { parseInline } from "../domain/inline.ts"

function InlineText({ text }: { text: string }) {
  const tokens = parseInline(text)
  return (
    <>
      {tokens.map((tok, i) => {
        switch (tok.kind) {
          case "code":
            return (
              <code key={i} className="inline-code">
                {tok.value}
              </code>
            )
          case "bold":
            return <strong key={i}>{tok.value}</strong>
          case "italic":
            return <em key={i}>{tok.value}</em>
          case "text":
            return <span key={i}>{tok.value}</span>
          default:
            throw new Error(`Unhandled inline token: ${JSON.stringify(tok)}`)
        }
      })}
    </>
  )
}

export function NodeCard({ node, active }: { node: AstNode; active: boolean }) {
  return (
    <div
      className="node-item"
      data-active={active ? "true" : "false"}
      aria-current={active ? "step" : undefined}
    >
      {node.kind === "heading" && node.depth === 1 && (
        <h1 className="node-h1">
          <InlineText text={node.text} />
        </h1>
      )}
      {node.kind === "heading" && node.depth === 2 && (
        <h2 className="node-h2">
          <InlineText text={node.text} />
        </h2>
      )}
      {node.kind === "heading" && node.depth === 3 && (
        <h3 className="node-h3">
          <InlineText text={node.text} />
        </h3>
      )}
      {node.kind === "paragraph" && (
        <p className="node-body">
          <InlineText text={node.text} />
        </p>
      )}
      {node.kind === "list-item" && (
        <div className="node-list">
          <span className="node-marker">{node.marker}</span>
          <p className="node-body">
            <InlineText text={node.text} />
          </p>
        </div>
      )}
      {node.kind === "quote" && (
        <blockquote className="node-quote">
          <InlineText text={node.text} />
        </blockquote>
      )}
      {node.kind === "code" && (
        <pre className="node-code">
          <code>{node.code}</code>
        </pre>
      )}
    </div>
  )
}
