import type { CodexGroup } from "../domain/reference-codex";
import { cliReadEntries } from "./codex-cli-read";
import { cliSetupEntries } from "./codex-cli-setup";

export const cliCommandsCodex: CodexGroup = {
  id: "commands",
  heading: "Live commands (14)",
  intro: "Every command is listed in kokumi describe. Click any row to inspect flags, agent directives, and linked exit recovery.",
  entries: [...cliReadEntries, ...cliSetupEntries],
};
