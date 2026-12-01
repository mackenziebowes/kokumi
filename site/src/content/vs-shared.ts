import { cited, type CompareEdge, type CompareRow, type FeatureRef } from "../domain/compare";

export const registryRule =
  "The Kokumi column is the feature registry. Planned, In progress, and Needs a decision are not things you can use today.";

export const partialWin =
  "A Kokumi win is only the part marked Live or Partly live. Partly live means the data is collected and the answer is not shown yet.";

export const switchNow = [
  "Deploy with the quickstart. Today that is wrangler and the schema, not a one-click button.",
  "Leave the old tracker in place until you trust the Kokumi counts.",
  "Use kokumi import umami or kokumi import plausible to load CSV or JSON history into visits.",
];

export const criteria = {
  ai: "AI crawlers, checked against published IP lists",
  markdown: "Markdown twins and llms.txt",
  screen: "A screen you can read",
  goals: "Goals",
  privacy: "Cookies and IP",
  selfhost: "Self Hosted & Open Source",
  hosted: "Cloud Hosting",
  sites: "Many sites",
  history: "Bring history with you",
  links: "Campaigns and tagged links",
  scorecard: "A post against your own median",
} as const;

export type CriterionId = keyof typeof criteria;

export const compareRowIds = Object.keys(criteria) as CriterionId[];

export function vsRow(id: CriterionId, key: string, them: ReturnType<typeof cited>, edge: CompareEdge): CompareRow {
  return { id, criterion: criteria[id], kokumi: { kind: "feature", key }, them, edge };
}

export function featureKey(cell: FeatureRef): string {
  return cell.key;
}
