export const featureStatuses = ["live", "partial", "building", "planned", "deciding"] as const;

export type FeatureStatus = (typeof featureStatuses)[number];

export const statusLabel: Record<FeatureStatus, string> = {
  live: "Live",
  partial: "Partly live",
  building: "In progress",
  planned: "Planned",
  deciding: "Needs a decision",
};
