import { privacyRows } from "../content/privacy";

export function PrivacyStorageTable() {
  return (
    <>
      <ul className="grid gap-3 md:hidden">
        {privacyRows.map((row) => (
          <li key={row.name} className="grid gap-2.5 border border-border bg-[var(--washi-card)] p-4 text-sm">
            <h3 className="font-heading text-base font-semibold text-[var(--sumi)]">{row.name}</h3>
            <dl className="grid gap-2">
              <div className="grid gap-0.5">
                <dt className="font-mono text-xs font-semibold text-[var(--sumi-muted)]">What is kept</dt>
                <dd className="leading-6 text-[var(--sumi)]">{row.keeps}</dd>
              </div>
              <div className="grid gap-0.5 border-t border-border/60 pt-2">
                <dt className="font-mono text-xs font-semibold text-[var(--sumi-muted)]">What is not kept</dt>
                <dd className="leading-6 text-[var(--sumi-muted)]">{row.omits}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto border border-border bg-[var(--washi-card)] md:block">
        <table className="w-full border-collapse text-left text-sm">
          <caption className="sr-only">What each Kokumi record stores</caption>
          <thead className="bg-[var(--washi)] font-mono text-xs text-[var(--sumi-muted)]">
            <tr className="border-b border-border">
              <th className="px-4 py-2.5 font-medium">Record</th>
              <th className="px-4 py-2.5 font-medium">What is kept</th>
              <th className="px-4 py-2.5 font-medium">What is not kept</th>
            </tr>
          </thead>
          <tbody>
            {privacyRows.map((row) => (
              <tr key={row.name} className="border-b border-border/60 align-top last:border-0">
                <th scope="row" className="px-4 py-3 font-medium text-[var(--sumi)]">{row.name}</th>
                <td className="px-4 py-3">{row.keeps}</td>
                <td className="px-4 py-3">{row.omits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
