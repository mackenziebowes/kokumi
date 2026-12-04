export const MOBILE_UA_PATTERN = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini|Mobile|Tablet|Mobi/i;

export type WashiBootBlockReason = "disabled:mobile" | "unsupported";

export interface WashiBootEnv {
  readonly hasWorker: boolean;
  readonly userAgent: string;
  readonly uaDataMobile?: boolean;
  readonly hasGpu: boolean;
}

type NavigatorWithUaData = Navigator & { readonly userAgentData?: { readonly mobile?: boolean } };

/** Return true when Chromium Client Hints or User-Agent identifies a mobile or tablet device. */
export function isMobileUserAgent(userAgent: string, uaDataMobile?: boolean): boolean {
  return uaDataMobile === true || MOBILE_UA_PATTERN.test(userAgent);
}

function readBrowserEnv(): WashiBootEnv {
  const hasNav = typeof navigator !== "undefined";
  const nav = hasNav ? (navigator as NavigatorWithUaData) : undefined;
  return {
    hasWorker: typeof Worker !== "undefined",
    userAgent: nav?.userAgent ?? "",
    uaDataMobile: nav?.userAgentData?.mobile,
    hasGpu: Boolean(hasNav && "gpu" in navigator),
  };
}

/** Return the reason Washi WebGPU shader boot is skipped, or null when ready to boot. */
export function washiBootBlockReason(hasOffscreen: boolean, env?: WashiBootEnv): WashiBootBlockReason | null {
  const e = env ?? readBrowserEnv();
  if (isMobileUserAgent(e.userAgent, e.uaDataMobile)) return "disabled:mobile";
  if (!e.hasWorker || !e.hasGpu || !hasOffscreen) return "unsupported";
  return null;
}
