import { adapters, rules, runner } from "@mbsi/lints";

const ROOTS = [
  "src",
  "cli/src",
  "cli/tests",
  "dashboard/src",
  "dashboard/server",
  "site/src",
  "tools",
];

type RoutedEntry = Awaited<ReturnType<typeof adapters.fsInputRouter.route>>[number];

function entryPath(entry: RoutedEntry): string {
  return entry.routed ? entry.input.path : entry.path;
}

function isExcluded(entry: RoutedEntry): boolean {
  const norm = entryPath(entry).replaceAll("\\", "/");
  return norm.includes("/components/ui/");
}

async function main() {
  const args = process.argv.slice(2);
  const asJson = args.includes("--json");
  const includePass = args.includes("--all");

  const routed = await adapters.fsInputRouter.route(ROOTS);
  const filtered = routed.filter((entry) => !isExcluded(entry));
  const { report, exitCode } = runner.runLints(filtered, rules.all);

  if (asJson) {
    const out = includePass
      ? report
      : { ...report, findings: report.findings.filter((f) => f.outcome.status !== "pass") };
    console.log(JSON.stringify(out, null, 2));
    process.exit(exitCode);
  }

  const enforced = report.findings.filter(
    (f) => f.lifecycle.stage === "enforced" && f.outcome.status !== "pass",
  );
  const shadow = report.findings.filter(
    (f) => f.lifecycle.stage === "shadow" && f.outcome.status !== "pass",
  );

  console.log(
    `mbsi-lints: ${report.filesChecked} files | enforced failures: ${enforced.length} | shadow findings: ${shadow.length}`,
  );
  for (const f of enforced) {
    const loc = f.outcome.location ?? f.path;
    console.error(`  [enforced] ${f.ruleId} ${loc}: ${f.outcome.message}`);
  }
  process.exit(exitCode);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(2);
});
