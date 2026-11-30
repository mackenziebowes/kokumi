import type { CtaAudience } from "./cta";
import type { Phase } from "./feature";

export type RouteKind = "page" | "stub";
export type IntegrationKind = "framework" | "notify" | "agent";

export type RouteAgent = {
  operator: string;
  token: string;
  verifiable: boolean;
  ranges: string;
};

export type Route = {
  path: string;
  title: string;
  phase: Phase;
  kind: RouteKind;
  indexable: boolean;
  parent: string;
  feature?: string;
  audience?: CtaAudience;
  agent?: RouteAgent;
  integrationKind?: IntegrationKind;
};

export type RouteSpec = {
  path: string;
  title: string;
  phase: Phase;
  kind: RouteKind;
  feature?: string;
  audience?: CtaAudience;
};
