import { estimateTokens } from "../domain/doc-loadout";
import { docMarkdown, type DocPageSpec } from "../domain/doc-page";
import { docsApiPath, docsApiSpec } from "./docs-api";
import { docsCliPath, docsCliSpec } from "./docs-cli";
import type { MachineTwinPath } from "./docs-facts";
import { docsHubMarkdown } from "./docs-hub";
import { docsPrivacyPath, docsPrivacySpec } from "./docs-privacy";
import { docsSelfHostingPath, docsSelfHostingSpec } from "./docs-self-hosting";
import { llmsText, markdownFor } from "./machine";
import { quickstartPath } from "./quickstart";
import { quickstartMarkdown } from "./quickstart-text";

function docTwin(path: string, spec: DocPageSpec): string {
  return `${markdownFor(path).trim()}\n\n${docMarkdown(spec)}`;
}

const twinBuilders: Record<MachineTwinPath, () => string> = {
  "/llms.txt": llmsText,
  "/docs.md": docsHubMarkdown,
  "/docs/quickstart.md": () => `${markdownFor(quickstartPath).trim()}\n\n${quickstartMarkdown()}`,
  "/docs/self-hosting.md": () => docTwin(docsSelfHostingPath, docsSelfHostingSpec),
  "/docs/api.md": () => docTwin(docsApiPath, docsApiSpec),
  "/docs/cli.md": () => docTwin(docsCliPath, docsCliSpec),
  "/docs/data-and-privacy.md": () => docTwin(docsPrivacyPath, docsPrivacySpec),
};

export function machineTokenSizes(): Record<string, number> {
  return Object.fromEntries(
    Object.entries(twinBuilders).map(([path, render]) => [path, estimateTokens(render())]),
  );
}
