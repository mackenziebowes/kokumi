import { FIT_GOALS, goalSpec, type FitGoal } from "../domain/phase2-fit";

export interface WayfindingDoor {
  readonly label: string;
  readonly detail: string;
  readonly href: string;
}

export interface WayfindingLane {
  readonly role: string;
  readonly summary: string;
  readonly doors: readonly WayfindingDoor[];
}

function doorsFor(ids: readonly FitGoal[]): readonly WayfindingDoor[] {
  return ids.flatMap((id) => {
    const goal = goalSpec(id);
    return [
      { label: goal.primaryLink.label, detail: goal.question, href: goal.primaryLink.href },
      { label: goal.secondaryLink.label, detail: goal.label, href: goal.secondaryLink.href },
    ];
  });
}

export const wayfinding = {
  title: "Choose Your Next Step",
  body: "Jump straight to the live demo, privacy spec, or setup path matched to your site.",
  lanes: [
    {
      role: "Measurement & Privacy",
      summary: `${FIT_GOALS[0].label} and ${FIT_GOALS[2].label.toLowerCase()} without consent popups.`,
      doors: doorsFor(["launch", "privacy"]),
    },
    {
      role: "Agents & Handoff",
      summary: `${FIT_GOALS[1].label} with read-only tokens or send one self-hosted brief.`,
      doors: doorsFor(["agent", "team"]),
    },
  ] as readonly WayfindingLane[],
};
