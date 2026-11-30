export type PageSurface = "html" | "markdown";

export type PageFile =
  | { kind: "page"; surface: PageSurface; path: string }
  | { kind: "dynamic"; surface: PageSurface }
  | { kind: "other" };

function routePath(file: string, ext: string): string {
  const stem = file.slice(0, -ext.length).replace(/(^|\/)index$/, "");
  return stem === "" ? "/" : `/${stem}`;
}

export function classifyPageFile(file: string): PageFile {
  if (file.includes("[")) {
    if (file.endsWith(".md.ts")) return { kind: "dynamic", surface: "markdown" };
    if (file.endsWith(".astro")) return { kind: "dynamic", surface: "html" };
    return { kind: "other" };
  }
  if (file.endsWith(".md.ts")) return { kind: "page", surface: "markdown", path: routePath(file, ".md.ts") };
  if (file.endsWith(".astro")) return { kind: "page", surface: "html", path: routePath(file, ".astro") };
  return { kind: "other" };
}

export function realRoutePaths(files: readonly string[], surface: PageSurface): Set<string> {
  const paths = new Set<string>();
  for (const file of files) {
    const found = classifyPageFile(file);
    if (found.kind === "page" && found.surface === surface) paths.add(found.path);
  }
  return paths;
}
