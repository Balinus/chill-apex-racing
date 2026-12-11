import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLeagueData, refreshLeagueCache } from "./fetch.server";

const { writeCache } = vi.hoisted(() => ({ writeCache: vi.fn() }));
vi.mock("./cache.server", () => ({ writeCache }));

function mockJustRace(events: { id: number; season: number }[], failSchedules = false) {
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url.includes("GetCommunityBySubdomain")) return Response.json({ CommunityId: 485, Name: "Chill Apex Racing", DescHtmlContent: "", DiscordUrl: "", PrimaryLogoUrl: "" });
    if (url.includes("GetCommunitySeasons")) return Response.json([{ SeasonID: 2324, Name: "World Tour Events Chapter 1", GameId: 4, Game: "AMS2", StartDate: "2027-01-01", EndDate: "2027-06-01", IsActive: true }]);
    if (url.includes("GetSeasonSchedules")) {
      if (failSchedules) return new Response("unavailable", { status: 503 });
      return Response.json({ ServerScheduleDetails: events.map(({ id, season }) => ({
        ServerScheduleId: id, ScheduleStartTime: "2027-01-01T12:00:00Z", TotalRegistered: 1,
        ServerSchedule: { SeasonId: season, TrackList: "track", ClassList: "class", QualifyDuration: 10, RaceDuration: 20 },
      })) });
    }
    return Response.json([]);
  }));
}

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("JustRace shared snapshots", () => {
  it("excludes linked events belonging to another championship before numbering rounds", async () => {
    mockJustRace([{ id: 765844, season: 2324 }, { id: 766278, season: 2323 }]);
    const data = await fetchLeagueData();
    expect(data.championships[0]!.rounds.map(r => [r.id, r.round, r.totalRounds])).toEqual([[765844, 1, 1]]);
    expect(data.tracks[0]!.rounds).toBe(1);
    expect(data.classes[0]!.rounds).toBe(1);
  });

  it("replaces the saved snapshot so deleted events do not survive the next update", async () => {
    mockJustRace([{ id: 1, season: 2324 }, { id: 2, season: 2324 }]);
    await refreshLeagueCache();
    mockJustRace([{ id: 2, season: 2324 }]);
    await refreshLeagueCache();
    const latest = writeCache.mock.calls[1]![0];
    expect(latest.championships[0].rounds.map((r: { id: number }) => r.id)).toEqual([2]);
    expect(writeCache.mock.calls[1]![1]).toBe(latest.fetchedAt);
  });

  it("does not replace the saved copy or timestamp if the event download fails", async () => {
    mockJustRace([], true);
    await expect(refreshLeagueCache()).rejects.toThrow("503");
    expect(writeCache).not.toHaveBeenCalled();
  });

  it("saves a genuinely empty calendar after all events are removed", async () => {
    mockJustRace([]);
    await refreshLeagueCache();
    expect(writeCache.mock.calls[0]![0].championships[0].rounds).toEqual([]);
  });
});