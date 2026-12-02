import { describe, expect, it } from "bun:test";
import { copyReduce } from "./copy-state";

describe("copyReduce", () => {
  it("transitions from idle to copied and back on reset", () => {
    const s1 = copyReduce("idle", { type: "copy_ok" });
    expect(s1).toBe("copied");
    expect(copyReduce(s1, { type: "reset" })).toBe("idle");
  });

  it("transitions to failed and recovers on copy_ok or reset", () => {
    const s1 = copyReduce("idle", { type: "copy_failed" });
    expect(s1).toBe("failed");
    expect(copyReduce(s1, { type: "copy_ok" })).toBe("copied");
    expect(copyReduce(s1, { type: "reset" })).toBe("idle");
  });
});
