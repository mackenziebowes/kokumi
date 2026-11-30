import type { FeatureStatus } from "./status";

export const featureGroups = ["see", "know", "plug-in"] as const;
export type FeatureGroup = (typeof featureGroups)[number];

export const phases = ["launch", "2", "3", "4"] as const;
export type Phase = (typeof phases)[number];

export type Feature = {
  key: string;
  name: string;
  oneLiner: string;
  status: FeatureStatus;
  statusNote: string;
  prUrl?: string;
  group: FeatureGroup;
  phase: Phase;
  path: string;
};

export function feature(
  key: string,
  name: string,
  oneLiner: string,
  status: FeatureStatus,
  statusNote: string,
  group: FeatureGroup,
  phase: Phase,
  path: string,
  prUrl?: string,
): Feature {
  return { key, name, oneLiner, status, statusNote, group, phase, path, ...(prUrl ? { prUrl } : {}) };
}
