import { expect, test } from "bun:test";
import { ctaModes, resolveCta, type CtaAudience, type CtaMode } from "./cta";

const audiences: CtaAudience[] = ["default", "writers", "publishers", "developers"];

test("every mode resolves a primary and a secondary", () => {
  for (const mode of ctaModes) {
    const pair = resolveCta(mode);
    expect(pair.primary.href.startsWith("/")).toBe(true);
    expect(pair.secondary.href.startsWith("/")).toBe(true);
    expect(pair.primary.label.includes("\u2014")).toBe(false);
  }
});

test("self-host is the launch default shape", () => {
  const pair = resolveCta("selfhost");
  expect(pair.primary).toMatchObject({ href: "/docs/quickstart", event: "deploy_click", shortLabel: "Deploy" });
  expect(pair.secondary).toMatchObject({ href: "/demo", event: "demo_open" });
});

test("small business and agencies see the waitlist first while self-hosting", () => {
  for (const mode of ["selfhost", "both"] as CtaMode[]) {
    for (const audience of ["small-business", "agencies"] as CtaAudience[]) {
      const pair = resolveCta(mode, audience);
      expect(pair.primary.href).toBe("/waitlist");
      expect(pair.secondary.event).toBe("deploy_click");
    }
  }
});

test("hosted mode points at signup, with self-host second", () => {
  const pair = resolveCta("hosted", "agencies");
  expect(pair.primary).toMatchObject({ href: "/signup", label: "Start free" });
  expect(pair.secondary.href).toBe("/docs/quickstart");
});

test("waitlist mode keeps the demo as the second action", () => {
  expect(resolveCta("waitlist").secondary.href).toBe("/demo");
  expect(resolveCta("both").secondary.href).toBe("/waitlist");
});

test("other audiences follow the mode", () => {
  for (const audience of audiences) {
    expect(resolveCta("selfhost", audience).primary.event).toBe("deploy_click");
  }
});
