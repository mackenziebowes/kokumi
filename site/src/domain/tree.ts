const override: Record<string, string> = {
  "/gallery": "/features/share-links",
  "/tools/link-builder": "/features/campaign-links",
  "/signup": "/pricing",
  "/login": "/pricing",
  "/status": "/pricing",
  "/brand": "/about",
  "/security": "/docs",
  "/deploy": "/docs",
};

export function parentOf(path: string, paths: Set<string>): string {
  if (path === "/") return "";
  const forced = override[path];
  if (forced && paths.has(forced)) return forced;
  const parts = path.split("/").filter(Boolean);
  for (let i = parts.length - 1; i > 0; i -= 1) {
    const candidate = `/${parts.slice(0, i).join("/")}`;
    if (paths.has(candidate)) return candidate;
  }
  if (path.startsWith("/features/") && paths.has("/product")) return "/product";
  if (path.startsWith("/switch/") && paths.has("/vs")) return "/vs";
  if (path.startsWith("/legal/") && paths.has("/about")) return "/about";
  return "/";
}
