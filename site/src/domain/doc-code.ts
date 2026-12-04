export type CommandScope =
  | { kind: "read" }
  | { kind: "mutate"; reversible: boolean }
  | { kind: "embed" };

export type ExpectedSignal = {
  code: string;
  proof: string;
};

export type DocCodeSpec = {
  lang: string;
  content: string;
  scope?: CommandScope;
  placeholders?: string[];
  expectedSignal?: ExpectedSignal;
};

export type CopyState =
  | { status: "idle" }
  | { status: "confirmed"; count: number }
  | { status: "staged"; count: number }
  | { status: "failed" };

export type CopyEvent =
  | { type: "COPY_OK" }
  | { type: "COPY_ERR" }
  | { type: "SETTLE" };

export function nextCopyState(state: CopyState, event: CopyEvent): CopyState {
  switch (event.type) {
    case "COPY_OK": {
      const count =
        state.status === "confirmed" || state.status === "staged"
          ? state.count + 1
          : 1;
      return { status: "confirmed", count };
    }
    case "COPY_ERR":
      return { status: "failed" };
    case "SETTLE":
      if (state.status === "confirmed") {
        return { status: "staged", count: state.count };
      }
      if (state.status === "failed") {
        return { status: "idle" };
      }
      return state;
    default:
      throw new Error(`Unhandled copy event: ${JSON.stringify(event)}`);
  }
}

export function scopeBadge(scope: CommandScope): {
  label: string;
  tone: "verified" | "claimed" | "human";
} {
  switch (scope.kind) {
    case "read":
      return { label: "READ", tone: "verified" };
    case "mutate":
      return {
        label: scope.reversible ? "MUTATE" : "MUTATE · IRREVERSIBLE",
        tone: "claimed",
      };
    case "embed":
      return { label: "EMBED", tone: "human" };
    default:
      throw new Error(`Unhandled scope: ${JSON.stringify(scope)}`);
  }
}

export function docCodeMarkdown(spec: DocCodeSpec): string {
  const fence = `\`\`\`${spec.lang}\n${spec.content.trimEnd()}\n\`\`\``;
  const meta: string[] = [];
  if (spec.scope) meta.push(`Scope: ${scopeBadge(spec.scope).label}`);
  if (spec.placeholders?.length) meta.push(`Vars: ${spec.placeholders.join(", ")}`);
  if (spec.expectedSignal) {
    meta.push(`Expect: ${spec.expectedSignal.code} (${spec.expectedSignal.proof})`);
  }
  return meta.length ? `${fence}\n\n> ${meta.join(" | ")}` : fence;
}
