import { Button } from "@/components/ui/button";
import { cueAttrs } from "../content/privacy-hypothesis";
import {
  claimSentence,
  privacyAbsent,
  privacyClaims,
  privacyDecision,
  privacyFaqs,
  privacyForget,
  privacyJob,
  privacyLinks,
  privacyProblem,
  privacyRows,
  privacySplit,
} from "../content/privacy";
import { eventAttrs } from "../ports/events";
import { CtaBand } from "./cta-band";
import { StatusBadge } from "./status-badge";

export function PrivacyPage() {
  const docs = privacyLinks[0];
  const related = privacyLinks.slice(1);
  return (
    <div className="grid gap-10">
      <p>{privacyJob}</p>
      <section className="grid gap-3" {...cueAttrs("hero")}>
        <h2 className="text-lg font-semibold">What people expect</h2>
        <p>{privacyProblem}</p>
        <p>{privacySplit}</p>
        <ul className="grid gap-1">
          {privacyClaims.map((claim) => (
            <li key={claim.line}>{claimSentence(claim)}</li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3" {...cueAttrs("proof")}>
        <h2 className="text-lg font-semibold">What is stored</h2>
        <div className="overflow-x-auto rounded-xl border border-border bg-[var(--washi-card)]">
          <table className="w-full border-collapse text-sm">
            <caption className="sr-only">What each Kokumi record stores</caption>
            <thead className="bg-[var(--washi)] font-mono text-xs text-muted-foreground">
              <tr className="border-b text-left">
                <th className="px-4 py-2.5 font-medium">Record</th>
                <th className="px-4 py-2.5 font-medium">What is kept</th>
                <th className="px-4 py-2.5 font-medium">What is not kept</th>
              </tr>
            </thead>
            <tbody>
              {privacyRows.map((row) => (
                <tr key={row.name} className="border-b border-border/60 align-top last:border-0">
                  <th scope="row" className="px-4 py-3 font-medium">{row.name}</th>
                  <td className="px-4 py-3">{row.keeps}</td>
                  <td className="px-4 py-3">{row.omits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">What is not stored</h2>
        <ul className="grid list-disc gap-2 pl-5">
          {privacyAbsent.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3">
        <h2 className="flex flex-wrap items-center gap-2 text-lg font-semibold">
          Zero raw IP default
          <StatusBadge feature="privacy" />
        </h2>
        <p>{privacyDecision}</p>
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Forget a reader</h2>
        <p>{privacyForget}</p>
      </section>
      <section className="grid gap-1">
        <h2 className="text-lg font-semibold">Questions</h2>
        {privacyFaqs.map((item) => (
          <details key={item.q} className="border-b py-3">
            <summary className="cursor-pointer font-medium">{item.q}</summary>
            <p className="mt-2 text-sm">{item.a}</p>
          </details>
        ))}
      </section>
      <section className="grid gap-3">
        <h2 className="text-lg font-semibold">Related</h2>
        <ul className="grid gap-1">
          {related.map((link) => (
            <li key={link.href}><a href={link.href}>{link.label}</a></li>
          ))}
        </ul>
      </section>
      <section className="grid gap-3" {...cueAttrs("cta")}>
        {docs ? (
          <Button asChild>
            <a href={docs.href} {...eventAttrs({ name: "cta_click", label: docs.label, feature: "privacy" })}>
              {docs.label}
            </a>
          </Button>
        ) : null}
        <CtaBand />
      </section>
    </div>
  );
}
