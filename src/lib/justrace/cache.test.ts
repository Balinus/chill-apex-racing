import { describe, expect, it, vi } from "vitest";
import { writeCache } from "./cache.server";

const { upsert } = vi.hoisted(() => ({ upsert: vi.fn() }));
vi.mock("@/integrations/supabase/client.server", () => ({ supabaseAdmin: { from: () => ({ upsert }) } }));

describe("snapshot storage", () => {
  it("reports a failed save instead of declaring the refresh successful", async () => {
    upsert.mockResolvedValue({ error: { message: "storage unavailable" } });
    await expect(writeCache({ championships: [] }, "2026-12-11T06:00:00Z")).rejects.toThrow("storage unavailable");
  });
});