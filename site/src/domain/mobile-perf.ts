export type MobilePerfViolationKind =
  | "runtime-svg-filter"
  | "mobile-backdrop-blur"
  | "eager-desktop-island-import";

export type MobilePerfViolation = {
  kind: MobilePerfViolationKind;
  file: string;
  line: number;
  detail: string;
};

const MOBILE_BLUR_COMPONENTS = new Set([
  "doc-minimap-mobile.tsx",
  "privacy-gate-diagram.tsx",
  "hero-lens-toggle.tsx",
]);

const EAGER_ISLAND_HOSTS = new Set([
  "basalt-hero.tsx",
  "washi-dual-lens.tsx",
  "washi-signal-horizon.tsx",
]);

const SVG_FILTER_RE = /<feTurbulence\b|filter:\s*url\(#[^)\s;]*\)?/gi;
const BACKDROP_BLUR_CLASS_RE = /(?<=^|[\s"'`{(])(?:[^\s"'`{}():]+:)*backdrop-blur-[^\s"'`{}()]*(?![\w-])/g;
const CSS_BLUR_RE = /(?:-webkit-)?backdrop-filter:\s*blur\([^)]*\)/gi;
const DESKTOP_MEDIA_RE = /min-width:\s*\d+px[\s\S]*pointer:\s*fine/i;
const STATIC_ISLAND_IMPORT_RE =
  /^[ \t]*import\s+(?:(?!type\b|\()(?:(?!\bfrom\b)[\s\S])*?\bfrom\s+)?["']\.\/(?:murmuration-canvas|washi-plate-surface)["']/gm;

function baseName(file: string): string {
  return file.split(/[\\/]/).pop() ?? file;
}

function lineAt(src: string, idx: number): number {
  let n = 1;
  for (let i = 0; i < idx; i++) if (src.charCodeAt(i) === 10) n++;
  return n;
}

function stripCommentsPreserveLines(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\/|<!--[\s\S]*?-->/g, (m) => m.replace(/[^\n]/g, " "));
}

function isUnguardedCssBlur(css: string, matchIdx: number): boolean {
  let depth = 0;
  let desktopMediaDepth = -1;
  let buf = "";

  for (let i = 0; i < matchIdx; i++) {
    const ch = css[i];
    if (ch === "{") {
      const head = buf.trim();
      depth++;
      if (desktopMediaDepth === -1 && /^@media\b/i.test(head) && DESKTOP_MEDIA_RE.test(head)) {
        desktopMediaDepth = depth;
      }
      buf = "";
    } else if (ch === ";" || ch === "}") {
      if (ch === "}") {
        if (depth === desktopMediaDepth) desktopMediaDepth = -1;
        depth = Math.max(0, depth - 1);
      }
      buf = "";
    } else {
      buf += ch;
    }
  }
  return desktopMediaDepth === -1;
}

/** Detect runtime SVG turbulence filters or `filter: url(#...)` references that stall mobile GPUs. */
export function findRuntimeSvgFilterViolations(source: string, file: string): MobilePerfViolation[] {
  const clean = stripCommentsPreserveLines(source);
  const out: MobilePerfViolation[] = [];
  for (const m of clean.matchAll(SVG_FILTER_RE)) {
    out.push({ kind: "runtime-svg-filter", file, line: lineAt(clean, m.index ?? 0), detail: m[0] });
  }
  return out;
}

/** Detect backdrop blur on mobile/card components or unguarded blur in command-header.css. */
export function findMobileBackdropBlurViolations(source: string, file: string): MobilePerfViolation[] {
  const name = baseName(file);
  const out: MobilePerfViolation[] = [];

  if (MOBILE_BLUR_COMPONENTS.has(name)) {
    for (const m of source.matchAll(BACKDROP_BLUR_CLASS_RE)) {
      out.push({ kind: "mobile-backdrop-blur", file, line: lineAt(source, m.index ?? 0), detail: m[0] });
    }
    return out;
  }

  if (name === "command-header.css") {
    const clean = stripCommentsPreserveLines(source);
    for (const m of clean.matchAll(CSS_BLUR_RE)) {
      const idx = m.index ?? 0;
      if (isUnguardedCssBlur(clean, idx)) {
        out.push({ kind: "mobile-backdrop-blur", file, line: lineAt(clean, idx), detail: m[0] });
      }
    }
  }
  return out;
}

/** Detect static top-level imports of heavy desktop-only islands instead of dynamic `import(...)`. */
export function findEagerDesktopIslandImports(source: string, file: string): MobilePerfViolation[] {
  if (!EAGER_ISLAND_HOSTS.has(baseName(file))) return [];
  const clean = stripCommentsPreserveLines(source);
  const out: MobilePerfViolation[] = [];
  for (const m of clean.matchAll(STATIC_ISLAND_IMPORT_RE)) {
    out.push({
      kind: "eager-desktop-island-import",
      file,
      line: lineAt(clean, m.index ?? 0),
      detail: m[0].trim(),
    });
  }
  return out;
}
