import { describe, expect, it } from "vitest";
import workflows from "./index";

describe("league refresh schedule", () => {
  it("runs only once a day instead of hourly", () => {
    expect(workflows.triggers).toHaveLength(1);
    expect(workflows.triggers[0]).toEqual(expect.objectContaining({
      cadence: { kind: "daily", at: [6] }, timeZone: "UTC", overlapPolicy: "skip",
    }));
  });
});