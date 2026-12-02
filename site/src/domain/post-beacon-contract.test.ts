import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dir, "../../..");
const visitJs = readFileSync(join(root, "assets/visit.js"), "utf8");
const postRs = readFileSync(join(root, "src/types/post.rs"), "utf8");

type HitBody = Record<string, unknown>;

function runVisitScript(metaTags: Record<string, string>): HitBody[] {
  const hits: HitBody[] = [];
  const doc = {
    currentScript: { getAttribute: () => "" },
    referrer: "",
    visibilityState: "visible",
    documentElement: { scrollHeight: 1000 },
    querySelector(selector: string) {
      const match = /^meta\[name="kokumi:([^"]+)"\]$/.exec(selector);
      if (!match) return null;
      const value = metaTags[match[1]];
      if (value === undefined) return null;
      return { getAttribute: (attr: string) => (attr === "content" ? value : null) };
    },
    addEventListener() {},
  };
  const loc = { pathname: "/blog/launch", search: "" };
  const scr = { width: 1440, height: 900 };
  const nav = { language: "en-US", sendBeacon: undefined };
  const mm = () => ({ matches: true });
  const addEvt = () => {};
  const perf = { now: () => 100 };
  const fetchStub = (url: string, init?: { body?: string }) => {
    if (url.endsWith("/api/hit") && init?.body) hits.push(JSON.parse(init.body));
    return Promise.resolve({ ok: true });
  };

  const runner = new Function(
    "document",
    "location",
    "screen",
    "navigator",
    "matchMedia",
    "addEventListener",
    "performance",
    "fetch",
    visitJs,
  );
  runner(doc, loc, scr, nav, mm, addEvt, perf, fetchStub);
  return hits;
}

test("visit.js emits label, publishedAt, and title from kokumi:* meta tags without published", () => {
  const [body] = runVisitScript({
    label: "post",
    publishedAt: "2026-10-18T16:00:00Z",
    title: "Launch",
  });
  expect(body).toBeDefined();
  expect(body.label).toBe("post");
  expect(body.publishedAt).toBe("2026-10-18T16:00:00Z");
  expect(body.title).toBe("Launch");
  expect("published" in body).toBe(false);
});

test("visit.js maps legacy kokumi:published meta tag to publishedAt", () => {
  const [body] = runVisitScript({
    published: "2026-10-18T16:00:00Z",
  });
  expect(body).toBeDefined();
  expect(body.publishedAt).toBe("2026-10-18T16:00:00Z");
  expect("published" in body).toBe(false);
  expect("label" in body).toBe(false);
  expect("title" in body).toBe(false);
});

test("visit.js omits label, publishedAt, published, and title on plain pages", () => {
  const [body] = runVisitScript({});
  expect(body).toBeDefined();
  expect(body.path).toBe("/blog/launch");
  expect("label" in body).toBe(false);
  expect("publishedAt" in body).toBe(false);
  expect("published" in body).toBe(false);
  expect("title" in body).toBe(false);
});

test("visit.js prefers kokumi:publishedAt over legacy kokumi:published when both exist", () => {
  const [body] = runVisitScript({
    publishedAt: "2026-10-19T12:00:00Z",
    published: "2026-10-18T16:00:00Z",
  });
  expect(body.publishedAt).toBe("2026-10-19T12:00:00Z");
  expect("published" in body).toBe(false);
});

test("visit.js trims whitespace from meta content and falls back when publishedAt is blank", () => {
  const [body] = runVisitScript({
    label: "  post  ",
    publishedAt: "   ",
    published: " 2026-10-18T16:00:00Z ",
    title: "   ",
  });
  expect(body.label).toBe("post");
  expect(body.publishedAt).toBe("2026-10-18T16:00:00Z");
  expect("title" in body).toBe(false);
});

test("cross-layer parity: src/types/post.rs reads label, publishedAt, and title from beacon", () => {
  expect(postRs).toContain('body["label"]');
  expect(postRs).toContain('body["publishedAt"]');
  expect(postRs).toContain('body["title"]');
});
