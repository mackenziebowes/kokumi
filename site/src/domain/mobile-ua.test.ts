import { describe, expect, test } from "bun:test";
import { isMobileBrowser, isMobileUserAgent, washiBootBlockReason, type WashiBootEnv } from "./mobile-ua";

const DESKTOP_LINUX_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const DESKTOP_MAC_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const DESKTOP_WIN_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0";

const MOBILE_UAS = [
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.6778.81 Mobile Safari/537.36",
  "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  "Mozilla/5.0 (Android 15; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
];

describe("isMobileUserAgent", () => {
  test("detects common mobile and tablet user agents and Client Hints mobile flag", () => {
    for (const ua of MOBILE_UAS) {
      expect(isMobileUserAgent(ua), ua).toBe(true);
    }
    expect(isMobileUserAgent(DESKTOP_LINUX_UA, true)).toBe(true);
  });

  test("returns false for desktop user agents unless uaDataMobile is true", () => {
    for (const ua of [DESKTOP_LINUX_UA, DESKTOP_MAC_UA, DESKTOP_WIN_UA, ""]) {
      expect(isMobileUserAgent(ua), ua).toBe(false);
      expect(isMobileUserAgent(ua, false), ua).toBe(false);
    }
  });
});

describe("washiBootBlockReason", () => {
  const fullDesktop: WashiBootEnv = {
    hasWorker: true,
    userAgent: DESKTOP_MAC_UA,
    uaDataMobile: false,
    hasGpu: true,
  };

  test("disables shader boot on mobile UAs even when WebGPU and Worker are available", () => {
    for (const userAgent of MOBILE_UAS) {
      expect(
        washiBootBlockReason(true, { ...fullDesktop, userAgent }),
        userAgent,
      ).toBe("disabled:mobile");
    }
    expect(washiBootBlockReason(true, { ...fullDesktop, uaDataMobile: true })).toBe("disabled:mobile");
  });

  test("returns unsupported on desktop when Worker, WebGPU, or OffscreenCanvas is missing", () => {
    expect(washiBootBlockReason(false, fullDesktop)).toBe("unsupported");
    expect(washiBootBlockReason(true, { ...fullDesktop, hasWorker: false })).toBe("unsupported");
    expect(washiBootBlockReason(true, { ...fullDesktop, hasGpu: false })).toBe("unsupported");
  });

  test("returns null when desktop browser supports offscreen WebGPU workers", () => {
    expect(washiBootBlockReason(true, fullDesktop)).toBeNull();
  });
});

describe("isMobileBrowser", () => {
  test("reads passed environment fields cleanly", () => {
    expect(isMobileBrowser({ userAgent: MOBILE_UAS[0] })).toBe(true);
    expect(isMobileBrowser({ userAgent: DESKTOP_MAC_UA, uaDataMobile: false })).toBe(false);
  });
});
