import { useEffect, useState } from "react";
import { reduceGate, type GateSample } from "../domain/privacy-gate";
import { PrivacyGateDiagram } from "./privacy-gate-diagram";

export interface BasaltPrivacyGateProps {
  title: string;
  body: string;
  facts: readonly string[];
  privacyHref: string;
  docsHref: string;
}

export function BasaltPrivacyGate(props: BasaltPrivacyGateProps) {
  const [sample, setSample] = useState<GateSample>("beacon");

  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("gate");
    if (param === "edge" || param === "midnight") setSample(param);
  }, []);

  return (
    <section
      id="privacy-gate"
      className="surface-basalt relative border-y-2 border-[var(--band-claimed-ink)] py-20 lg:py-24"
      data-surface="basalt"
      aria-label="Zero-trace privacy gate"
    >
      <div className="material-grain-basalt" aria-hidden="true" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(122deg, transparent 36%, rgba(235, 221, 184, 0.065) 47%, rgba(90, 184, 150, 0.03) 53%, transparent 62%)",
        }}
        aria-hidden="true"
      />
      <div className="meridian-spine z-[2]" aria-hidden="true" />
      <div className="meridian-ticks z-[2]" aria-hidden="true" />

      <div className="relative z-10 mx-auto grid max-w-6xl items-start gap-12 px-4 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.18fr)]">
        <div>
          <h2 className="font-heading text-[clamp(2rem,3.4vw,2.9rem)] font-medium leading-[1.06] tracking-[-0.03em] text-[var(--basalt-ink)]">
            {props.title}
          </h2>
          <p className="mt-4 max-w-[44ch] text-base leading-relaxed text-[var(--basalt-ink)]/82">{props.body}</p>

          <ul className="mt-6 grid gap-3.5 text-base leading-relaxed text-[var(--basalt-ink)]/82">
            {props.facts.map((fact) => (
              <li key={fact} className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
                <span className="mt-2.5 h-[2px] w-3 bg-[var(--band-verified)]" aria-hidden="true" />
                <span>{fact}</span>
              </li>
            ))}
          </ul>

          <div className="mt-7 flex flex-wrap gap-5 border-t border-[var(--basalt-hair)] pt-5 text-sm font-medium">
            <a href={props.privacyHref}>Privacy architecture</a>
            <a href={props.docsHref}>Data and privacy docs</a>
          </div>
        </div>

        <PrivacyGateDiagram
          sample={sample}
          onSelect={(next) => setSample((cur) => reduceGate(cur, { type: "select", sample: next }))}
        />
      </div>
    </section>
  );
}
