import { FIT_GOALS, goalSpec, type FitGoal } from "../domain/phase2-fit";
import { WashiLegend } from "./washi-backdrop";

export interface FitGoalPickerProps {
  title: string;
  body: string;
  selectedGoal: FitGoal;
  onSelectGoal: (goal: FitGoal) => void;
}

const cardTone = "border border-washi-hair bg-washi-card";
const goalClass = (on: boolean) =>
  `grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border px-3.5 py-2.5 text-left text-sm transition-colors ${
    on ? "border-sumi bg-sumi text-washi" : `${cardTone} text-sumi hover:border-sumi/50`
  }`;

export function FitGoalPicker({ title, body, selectedGoal, onSelectGoal }: FitGoalPickerProps) {
  const active = goalSpec(selectedGoal);

  return (
    <div className="grid gap-5" data-keep-clear>
      <h2 className="font-heading text-[clamp(2rem,3.4vw,2.9rem)] font-medium leading-[1.06] tracking-[-0.03em] text-sumi">
        {title}
      </h2>
      <p className="max-w-[46ch] text-base leading-relaxed text-sumi-muted">{body}</p>
      <div className="grid gap-2" role="group" aria-label="Choose what you need">
        {FIT_GOALS.map((goal) => (
          <button
            key={goal.id}
            type="button"
            aria-pressed={selectedGoal === goal.id}
            onClick={() => onSelectGoal(goal.id)}
            className={goalClass(selectedGoal === goal.id)}
          >
            <span>{goal.question}</span>
            <span className="font-mono text-xs opacity-75">{goal.label}</span>
          </button>
        ))}
      </div>
      <div className={`grid min-h-[7.5rem] content-between gap-3 p-4 ${cardTone}`} aria-live="polite">
        <p className="text-base leading-relaxed text-sumi">{active.outcome}</p>
        <div className="inline-grid grid-flow-col gap-5 text-sm font-medium">
          <a href={active.primaryLink.href}>{active.primaryLink.label}</a>
          <a href={active.secondaryLink.href}>{active.secondaryLink.label}</a>
        </div>
      </div>
      <WashiLegend />
    </div>
  );
}
