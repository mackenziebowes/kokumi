export type CssViolationKind =
  | "unlayered-rule"
  | "surface-descendant-override"
  | "duplicate-ring-of-fire"
  | "rounded-container";

export type CssViolation = {
  kind: CssViolationKind;
  file: string;
  line: number;
  selector: string;
};

const TOP_AT_ALLOW = /^@(?:layer|theme|keyframes)\b/i;
const SURFACE_DESC_RE = /(?:^|[\s,;{}])(?:main\s+)?\[data-surface=["'](?:washi|basalt)["']\]\s+(?:a\b|\.status-[a-z-]+)/i;

function lineAt(src: string, idx: number): number {
  let n = 1;
  for (let i = 0; i < idx; i++) if (src.charCodeAt(i) === 10) n++;
  return n;
}

function stripCommentsPreserveLines(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
}

export function findCssViolations(css: string, file: string): CssViolation[] {
  const clean = stripCommentsPreserveLines(css);
  const out: CssViolation[] = [];
  let depth = 0;
  let inMediaCheck = false;
  let buf = "";
  let bufStart = 0;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (buf === "" && /\s/.test(ch)) continue;
    if (buf === "") bufStart = i;

    if (ch === ";" && (depth === 0 || inMediaCheck)) {
      const stmt = buf.trim();
      if (stmt.includes("ring-of-fire.css")) {
        out.push({ kind: "duplicate-ring-of-fire", file, line: lineAt(clean, bufStart), selector: stmt });
      }
      buf = "";
    } else if (ch === "{") {
      const head = buf.trim();
      const line = lineAt(clean, bufStart);
      if (SURFACE_DESC_RE.test(head)) {
        out.push({ kind: "surface-descendant-override", file, line, selector: head });
      }
      if (depth === 0) {
        if (head.startsWith("@media")) {
          inMediaCheck = !/prefers-reduced-motion/i.test(head);
        } else if (head !== ":root" && !TOP_AT_ALLOW.test(head)) {
          out.push({ kind: "unlayered-rule", file, line, selector: head });
        }
      } else if (inMediaCheck && depth === 1) {
        if (head !== ":root" && !/^@layer\b/i.test(head)) {
          out.push({ kind: "unlayered-rule", file, line, selector: head });
        }
      }
      depth++;
      buf = "";
    } else if (ch === "}") {
      depth = Math.max(0, depth - 1);
      if (depth === 0) inMediaCheck = false;
      buf = "";
    } else {
      buf += ch;
    }
  }
  return out;
}

// Kokumi corners are 0px. Only `rounded-full` (6-8px status dots) and `rounded-sm` or `rounded-none` pass.
const ROUNDED_RE = /(?<=^|[\s"'`{(])(?:[^\s"'`{}():]+:)*rounded-(?:md|lg|xl|2xl|3xl)(?![\w-])/g;

export function findRoundedContainers(source: string, file: string): CssViolation[] {
  const out: CssViolation[] = [];
  for (const m of source.matchAll(ROUNDED_RE)) {
    out.push({ kind: "rounded-container", file, line: lineAt(source, m.index ?? 0), selector: m[0] });
  }
  return out;
}
