export const compareEdges = ["them", "kokumi", "split"] as const;
export type CompareEdge = (typeof compareEdges)[number];

export type SourceRef = { href: string; label: string };

export type Sourced = {
  value: string;
  sources: SourceRef[];
  checkedOn: string;
};

export type FeatureRef = { kind: "feature"; key: string };

export type CompareRow = {
  id: string;
  criterion: string;
  kokumi: FeatureRef;
  them: Sourced;
  edge: CompareEdge;
};

export type VsFaq = { q: string; a: string };

export type VsDoc = {
  path: string;
  name: string;
  description: string;
  summary: string;
  stay: string;
  switchTo: string;
  rows: CompareRow[];
  faqs: VsFaq[];
  giveUp?: Sourced[];
  switchPath: string;
};

export const checkedOn = "2026-11-30";

export function cited(value: string, sources: SourceRef[]): Sourced {
  return { value, sources, checkedOn };
}
