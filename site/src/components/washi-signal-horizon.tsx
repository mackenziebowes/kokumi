import { useEffect, useState } from "react";
import { HORIZON_OUTCOMES, reduceHorizon, type HorizonItem } from "../domain/signal-horizon";
import { SignalHorizonChart } from "./signal-horizon-chart";
import { WashiPlateSurface } from "./washi-plate-surface";

export function WashiSignalHorizon({ items }: { items: HorizonItem[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const raw = Number(new URLSearchParams(window.location.search).get("post"));
    if (Number.isInteger(raw) && raw >= 0 && raw < items.length) setIndex(raw);
  }, [items.length]);

  const active = items[index] ?? items[0];
  if (!active) return null;

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setIndex((cur) => reduceHorizon(cur, items.length, { type: "step", dir: 1 }));
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setIndex((cur) => reduceHorizon(cur, items.length, { type: "step", dir: -1 }));
    }
  }

  return (
    <section
      id="signal-horizon"
      className="surface-washi relative overflow-hidden border-b border-[var(--washi-hair)] py-20 lg:py-24"
      data-surface="washi"
      aria-label="Signal horizon"
    >
      <div className="material-grain-washi" aria-hidden="true" />
      <WashiPlateSurface scene="signal-horizon" attendKey={index} />

      <div className="relative z-10 mx-auto max-w-6xl px-4">
        <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.2fr)]">
          <div className="min-w-0" data-keep-clear>
            <h2 className="font-heading text-[clamp(2rem,3.4vw,2.9rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--sumi)]">
              Stop shipping into a void.
            </h2>
            <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-[var(--sumi-muted)]">
              Compare every new piece at day 1, 7, and 30 against your own median, instead of watching partial today drop every morning.
            </p>

            <div
              className="mt-7 grid min-w-0 gap-2"
              role="tablist"
              aria-label="Select featured post"
              onKeyDown={onKeyDown}
            >
              {items.map((item, i) => {
                const selected = i === index;
                return (
                  <button
                    key={item.path}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setIndex((cur) => reduceHorizon(cur, items.length, { type: "select", index: i }))}
                    className={`flex min-w-0 w-full items-center justify-between gap-2 rounded border px-3.5 py-2.5 text-left text-xs ${
                      selected
                        ? "border-[var(--sumi)] bg-[var(--sumi)] text-[var(--washi)]"
                        : "border-[var(--washi-hair)] bg-[var(--washi-card)] text-[var(--sumi)] hover:border-[var(--sumi)]/40"
                    }`}
                  >
                    <span className="min-w-0 truncate font-medium">{item.title}</span>
                    <span className={`telemetry-num shrink-0 font-mono text-xs ${selected ? "text-[var(--washi)]/85" : "text-[var(--sumi-muted)]"}`}>
                      <span className="hidden sm:inline">{item.day30 === null ? `D7 ${item.day7}` : `D30 ${item.day30}`} · </span>
                      {item.ratioLabel}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="min-w-0" data-keep-clear>
            <SignalHorizonChart item={active} />
          </div>
        </div>

        <div className="mt-14 grid gap-6 border-t border-[var(--washi-hair)] pt-10 md:grid-cols-3" data-keep-clear>
          {HORIZON_OUTCOMES.map((out) => (
            <div key={out.title} className="rounded border border-[var(--washi-hair)] bg-[var(--washi-card)]/90 p-5">
              <h3 className="font-heading text-base font-medium text-[var(--sumi)]">{out.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[var(--sumi-muted)]">{out.body}</p>
              <div className="mt-4 flex flex-wrap gap-4 text-xs font-medium">
                {out.links.map((lnk) => (
                  <a key={lnk.href} href={lnk.href}>{lnk.label}</a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
