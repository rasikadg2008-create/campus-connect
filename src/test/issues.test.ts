import { describe, expect, it } from "vitest";
import { NEXT_STATUS, buildSeed, computeStats, issueInputSchema } from "@/lib/issues";

describe("issue rules", () => {
  it("workflow goes Pending → In Progress → Resolved", () => {
    expect(NEXT_STATUS.Pending).toBe("In Progress");
    expect(NEXT_STATUS["In Progress"]).toBe("Resolved");
    expect(NEXT_STATUS.Resolved).toBeNull();
  });
  it("stats count each status", () => {
    const seed = buildSeed();
    const s = computeStats(seed);
    expect(s.pending + s.inProgress + s.resolved).toBe(seed.length);
  });
  it("rejects categories outside the allowed five", () => {
    const r = issueInputSchema.safeParse({ title: "Broken light", category: "Security", location: "Main Library", description: "Light flickers all evening long", priority: "Low" });
    expect(r.success).toBe(false);
  });
});
