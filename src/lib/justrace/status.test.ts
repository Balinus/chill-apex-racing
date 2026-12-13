import { describe, expect, it } from "vitest";
import { championshipStatus, cleanCarDescription, eventStatus, raceCounts, qualifyingStart } from "./status";
import type { Round } from "../justrace.functions";

const at = "2026-12-12T21:54:00Z";
const round = (overrides: Partial<Round> = {}): Round => ({
  id: 1, championshipId: 1, championship: "Test", round: 1, totalRounds: 1,
  start: "2027-01-01T13:43:00Z", trackId: "track", track: "Track", carClass: "GT4",
  qualifyMins: 14, raceMins: 22, registered: 0, image: null, trackImage: null,
  finished: false, ...overrides,
});

describe("accurate event labels", () => {
  it("shows World Tour qualifying at 08:45 Montréal in winter and summer, separate from server opening", () => {
    expect(qualifyingStart(round({ championship: "World Tour Events Chapter 1", start: "2026-12-04T13:43:00Z" }))).toBe("2026-12-04T13:45:00.000Z");
    expect(qualifyingStart(round({ championship: "World Tour Events Chapter 2", start: "2027-03-26T12:43:00Z" }))).toBe("2027-03-26T12:45:00.000Z");
    expect(qualifyingStart(round({ championship: "World Tour Hot Laps Chapter 1", kind: "hotlap" }))).toBeNull();
    expect(qualifyingStart(round({ championship: "Casual Riders" }))).toBeNull();
  });
  it("shows 2027 championships as Upcoming even when JustRace marks them active", () => {
    expect(championshipStatus({ start: "2027-03-26T12:43:00Z", end: "2027-06-18T12:43:00Z", active: true }, at)).toBe("Upcoming");
  });
  it("keeps past events without results out of Upcoming without declaring cancellation", () => {
    expect(eventStatus(round({ start: "2026-11-26T07:43:00Z" }), at)).toBe("No results");
    expect(eventStatus(round({ start: "2026-12-10T21:16:00Z" }), at)).toBe("No results");
  });
  it("preserves completed status rather than treating every past event as missing results", () => {
    expect(eventStatus(round({ finished: true, start: "2026-12-04T13:43:00Z" }), at)).toBe("Completed");
  });
  it("separates held races from scheduled races and Hot Laps events", () => {
    expect(raceCounts([round({ finished: true }), round(), round({ kind: "hotlap" }), round({ start: "2026-12-10T21:16:00Z" })], at))
      .toEqual({ completed: 1, scheduled: 1, hotLaps: 1, noResults: 1 });
  });
  it("removes the Choose car on join placeholder without removing real models", () => {
    expect(cleanCarDescription("Choose car on join, Sauber Mercedes C9, Porsche 962C")).toBe("Sauber Mercedes C9, Porsche 962C");
  });
});