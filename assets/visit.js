(() => {
  const s = document.currentScript;
  const attr = (k) => (s && s.getAttribute(k) || "").trim();
  const base = attr("data-endpoint").replace(/\/+$/, "");
  const view = typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36);
  const host = (location.hostname || "").toLowerCase();
  const normHost = (h) => h.toLowerCase().replace(/^www\./, "");
  const isLocal = location.protocol === "file:" || host === "localhost" || host === "127.0.0.1" || host === "[::1]";
  const prodHost = attr("data-prod-host");
  const skip = (isLocal && !(s && s.hasAttribute && s.hasAttribute("data-allow-local"))) || (prodHost && normHost(host) !== normHost(prodHost));
  const w = typeof window !== "undefined" ? window : null;
  if (skip) {
    if (w) w.kokumi = { view, skipped: true, event: () => {} };
    return;
  }

  const meta = (n) => {
    const el = document.querySelector(`meta[name="kokumi:${n}"]`);
    return el ? (el.getAttribute("content") || "").trim() : "";
  };
  const normKind = (k) => {
    const v = (k || "").trim().toLowerCase();
    return !v || v === "submit" ? "submitted" : v;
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

  const sendEvents = (items) => {
    if (!items.length) return;
    send("/api/events", { view, path: location.pathname, events: items }, false);
  };
  const toEvent = (component, opts = {}) => {
    const c = String(component || "").trim();
    if (!c) return null;
    return {
      c,
      a: String(opts.area || "").trim(),
      s: String(opts.section || "").trim(),
      k: normKind(opts.kind),
      n: Number.isFinite(opts.n) ? Math.max(1, Math.round(opts.n)) : 1,
      ms: Number.isFinite(opts.ms) ? Math.max(0, Math.round(opts.ms)) : 0,
    };
  };
  const track = (component, opts) => {
    const item = toEvent(component, opts);
    if (item) sendEvents([item]);
  };
  const queued = w && w.kokumi && Array.isArray(w.kokumi.q) ? w.kokumi.q : [];
  if (w) w.kokumi = { view, event: track };
  const decl = [];
  if (document.querySelectorAll) {
    for (const el of document.querySelectorAll('meta[name="kokumi:event"]')) {
      const raw = (el.getAttribute("content") || "").trim();
      const [comp, kind] = raw.split(":");
      const item = toEvent(comp, { kind, area: "meta" });
      if (item) decl.push(item);
    }
    for (const el of document.querySelectorAll("[data-kokumi-event]")) {
      const comp = (el.getAttribute("data-kokumi-event") || "").trim();
      const item = toEvent(comp, {
        kind: el.getAttribute("data-kokumi-kind") || "",
        area: el.getAttribute("data-kokumi-area") || "",
        section: el.getAttribute("data-kokumi-section") || "",
      });
      if (item) decl.push(item);
    }
  }
  for (const args of queued) {
    if (Array.isArray(args)) {
      const item = toEvent(args[0], args[1]);
      if (item) decl.push(item);
    }
  }
  sendEvents(decl);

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
  document.addEventListener("click", (ev) => {
    const t = ev && ev.target;
    const a = t && t.closest ? t.closest("a[href]") : null;
    if (!a) return;
    const href = a.getAttribute("href") || "";
    let dest;
    try { dest = new URL(href, location.href); } catch (e) { return; }
    if (dest.protocol === "mailto:") {
      const subject = (dest.searchParams.get("subject") || "").trim().slice(0, 80);
      if (subject) track(("mailto:" + subject).slice(0, 160), { kind: "clicked", area: "outbound" });
      return;
    }
    if (dest.protocol !== "http:" && dest.protocol !== "https:") return;
    const destHost = normHost(dest.hostname || "");
    if (!destHost || destHost === normHost(host)) return;
    const path = (dest.pathname || "/").split("?")[0].slice(0, 100);
    track(("outbound:" + destHost + path).slice(0, 160), { kind: "clicked", area: "outbound" });
  }, true);
  let sentEngaged = false;
  addEventListener("pagehide", () => {
    if (sentEngaged) return;
    sentEngaged = true;
    if (visibleSince !== null) visibleMs += performance.now() - visibleSince;
    measureScroll();
    send("/api/engaged", { view, visible_ms: Math.round(visibleMs), deepest_scroll: deepest }, true);
  });
})();
