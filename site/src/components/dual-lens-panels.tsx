import type { DualLensData, DualLensTab } from "../domain/dual-lens";
import { DualOperatorList, DualSparkline } from "./dual-lens-charts";

export function DualLensPanels({ data, tab }: { data: DualLensData; tab: DualLensTab }) {
  if (tab === "agent") {
    return (
      <div className="p-5" role="tabpanel" aria-labelledby="dual-tab-agent">
        <div className="rounded border border-[var(--washi-hair)] bg-[var(--basalt)] p-4 font-mono text-xs leading-relaxed text-[var(--basalt-ink)]">
          <div className="mb-3 border-b border-[var(--basalt-hair)] pb-2.5 text-[var(--basalt-muted)]">
            $ <span className="font-medium text-[var(--basalt-ink)]">kokumi moved --since yesterday --json</span>
          </div>
          <pre className="telemetry-num m-0 overflow-x-auto whitespace-pre-wrap break-words text-[12px] text-[var(--basalt-ink)]/90">
            {data.cliJson}
          </pre>
        </div>
      </div>
    );
  }

  return (
    <div className="p-5" role="tabpanel" aria-labelledby="dual-tab-human">
      <div className="grid grid-cols-1 divide-y divide-[var(--washi-hair)] rounded border border-[var(--washi-hair)] bg-[#fcfaf5] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="p-4">
          <div className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--sumi-muted)]">
            Peak day ({data.peakDay})
          </div>
          <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
            <span className="telemetry-num font-heading text-3xl font-semibold text-[var(--sumi)]">
              {data.peakPeople.toLocaleString()}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[var(--band-moved)]">
              <span className="hanko-dot" aria-hidden="true" />
              {data.deltaLabel}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--sumi-muted)]">
            {data.people14d.toLocaleString()} people across 14 days
          </p>
        </div>

        <div className="p-4">
          <div className="font-mono text-xs uppercase tracking-[0.08em] text-[var(--sumi-muted)]">
            Verified AI swarm (14d)
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="telemetry-num font-heading text-3xl font-semibold text-[var(--sumi)]">
              {data.verifiedAi14d.toLocaleString()}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[var(--sumi-muted)]">
            +{data.claimedAi14d.toLocaleString()} claimed UA at edge
          </p>
        </div>
      </div>

      <DualOperatorList operators={data.operators} />

      <div className="mt-4 rounded border border-[var(--washi-hair)] bg-[#fcfaf5] p-4">
        <div className="mb-1 flex flex-wrap justify-between gap-2 font-mono text-xs">
          <span className="truncate text-[var(--sumi)]">{data.topPostPath}</span>
          <span className="text-[var(--sumi-muted)]">{data.topPostPeople} views in 14d</span>
        </div>
        <DualSparkline points={data.sparkPoints} median={data.medianPeople} />
      </div>
    </div>
  );
}
