export type CopyState = "idle" | "copied" | "failed";

export type CopyEvent =
  | { type: "copy_ok" }
  | { type: "copy_failed" }
  | { type: "reset" };

export function copyReduce(state: CopyState, event: CopyEvent): CopyState {
  switch (event.type) {
    case "copy_ok":
      return "copied";
    case "copy_failed":
      return "failed";
    case "reset":
      return "idle";
    default:
      throw new Error(`Unhandled copy event: ${JSON.stringify(event)}`);
  }
}
