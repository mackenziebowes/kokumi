(() => {
  const s = document.currentScript;
  const base = (s && s.getAttribute("data-endpoint") || "").replace(/\/+$/, "");
  const view = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
  const meta = (n) => {
    const el = document.querySelector(`meta[name="kokumi:${n}"]`);
    return el ? (el.getAttribute("content") || "").trim() : "";
  };
  const q = new URLSearchParams(location.search);
  const device = matchMedia("(hover:hover) and (pointer:fine)").matches ? "desktop" : "phone";
  const hit = {
    view,
    path: location.pathname,
    ref: q.get("ref") || q.get("utm_source") || "",
    referrer: document.referrer || "",
    screen: `${screen.width}x${screen.height}`,
    language: (navigator.language || "").slice(0, 5),
    device,
  };
  for (const k of ["_k", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    const v = (q.get(k) || "").trim();
    if (v) hit[k] = v;
  }
  if (q.has("_k") && typeof history !== "undefined" && history.replaceState) {
    q.delete("_k");
    const qs = q.toString();
    history.replaceState(null, "", `${location.pathname}${qs ? `?${qs}` : ""}${location.hash || ""}`);
  }
  const label = meta("label");
  const published = meta("publishedAt") || meta("published");
  const title = meta("title");
  if (label) hit.label = label;
  if (published) hit.publishedAt = published;
  if (title) hit.title = title;

  const send = (route, data, beacon) => {
    const body = JSON.stringify(data);
    if (beacon && navigator.sendBeacon) {
      navigator.sendBeacon(`${base}${route}`, new Blob([body], { type: "application/json" }));
      return;
    }
    fetch(`${base}${route}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  };

  send("/api/hit", hit, false);

  let visibleMs = 0;
  let visibleSince = document.visibilityState === "hidden" ? null : performance.now();
  let deepest = 0;
  const measureScroll = () => {
    const doc = document.documentElement;
    const total = Math.max(doc.scrollHeight - innerHeight, 1);
    const pct = Math.min(100, Math.max(0, Math.round(((scrollY + innerHeight) / (total + innerHeight)) * 100)));
    if (pct > deepest) deepest = pct;
  };
  document.addEventListener("visibilitychange", () => {
    const now = performance.now();
    if (document.visibilityState === "hidden" && visibleSince !== null) {
      visibleMs += now - visibleSince;
      visibleSince = null;
    } else if (document.visibilityState === "visible" && visibleSince === null) {
      visibleSince = now;
    }
  });
  addEventListener("scroll", measureScroll, { passive: true });
  let sentEngaged = false;
  addEventListener("pagehide", () => {
    if (sentEngaged) return;
    sentEngaged = true;
    if (visibleSince !== null) visibleMs += performance.now() - visibleSince;
    measureScroll();
    send("/api/engaged", { view, visible_ms: Math.round(visibleMs), deepest_scroll: deepest }, true);
  });
})();
