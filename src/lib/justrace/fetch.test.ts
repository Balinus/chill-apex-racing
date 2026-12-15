import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchLeagueData, refreshLeagueCache } from "./fetch.server";

const { writeCache } = vi.hoisted(() => ({ writeCache: vi.fn() }));
vi.mock("./cache.server", () => ({ writeCache }));

function mockJustRace(
  events: { id: number; season: number; championshipRound?: boolean; closes?: string }[],
  failSchedules = false,
  completed: number[] = [],
  hotLap = false,
) {
  const championshipRoundIds = events.filter((event) => event.championshipRound !== false).map((event) => event.id);
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url.includes("GetCommunityBySubdomain")) return Response.json({ CommunityId: 485, Name: "Chill Apex Racing", DescHtmlContent: "", DiscordUrl: "", PrimaryLogoUrl: "" });
    if (url.includes("GetCommunitySeasons")) return Response.json([{ SeasonID: 2324, Name: hotLap ? "World Tour Hot Laps Chapter 1" : "World Tour Events Chapter 1", GameId: 4, Game: "AMS2", StartDate: "2027-01-01", EndDate: "2027-06-01", IsActive: true }]);
    if (url.includes("GetSeasonSchedules")) {
      if (failSchedules) return new Response("unavailable", { status: 503 });
      return Response.json({ ServerScheduleDetails: events.map(({ id, season, closes }) => ({
        ServerScheduleId: id, ScheduleStartTime: "2027-01-01T12:00:00Z", TotalRegistered: 1,
        SeasonSchedules: championshipRoundIds.join("|"),
        ServerSchedule: { SeasonId: season, TrackList: "track", ClassList: "class", QualifyDuration: hotLap ? 0 : 10, RaceDuration: hotLap ? 0 : 20, PracticeDuration: hotLap ? 240 : 0, ToDateTime: closes },
      })) });
    }
    if (url.includes("GetSeasonStandings")) {
      return Response.json(completed.length ? [{
        SteamId: "driver", Fullname: "Human Driver",
        ...Object.fromEntries(completed.map((id) => [`track|${id}|session`, { Data: [{
          ServerScheduleId: id, SessionInfoId: id, Position: 1, QualifyPosition: 1,
          FinishStatus: "Finished", DriverLaps: 10, Points: 25,
          BonusForFastestLap: 0, BonusForPolePosition: 0, PointsAdjustment: 0,
          HasSessionRun: true, IsVoided: false,
        }] }])),
      }] : []);
    }
    return Response.json([]);
  }));
}

afterEach(() => { vi.unstubAllGlobals(); vi.clearAllMocks(); });

describe("JustRace shared snapshots", () => {
  it("does not finish Hot Laps when a session ends before the event's closing time", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-15T19:07:00Z"));
    mockJustRace([{ id: 766278, season: 2324, closes: "2026-12-18T13:30:00Z" }], false, [766278], true);
    expect((await fetchLeagueData()).championships[0]!.rounds[0]!.finished).toBe(false);
    vi.restoreAllMocks();
  });
  it("finishes Hot Laps with recorded results after the event closes", async () => {
    vi.spyOn(Date, "now").mockReturnValue(Date.parse("2026-12-18T14:00:00Z"));
    mockJustRace([{ id: 766278, season: 2324, closes: "2026-12-18T13:30:00Z" }], false, [766278], true);
    expect((await fetchLeagueData()).championships[0]!.rounds[0]!.finished).toBe(true);
    vi.restoreAllMocks();
  });
  it("recognizes the Hot Laps championship's open-practice events as a separate type", async () => {
    mockJustRace([{ id: 766278, season: 2324 }], false, [], true);
    const data = await fetchLeagueData();
    expect(data.championships[0]!.rounds[0]!.kind).toBe("hotlap");
    expect(data.championships[0]!.rounds[0]!.practiceMins).toBe(240);
  });
  it("keeps Casual Riders practice sessions out of the calendar and its completed races out of upcoming", async () => {
    mockJustRace([
      { id: 765154, season: 2324 },
      { id: 766027, season: 2324, championshipRound: false },
      { id: 765173, season: 2324 },
      { id: 766336, season: 2324, championshipRound: false },
      { id: 765247, season: 2324 },
      { id: 765248, season: 2324 },
      { id: 765291, season: 2324 },
      { id: 765249, season: 2324 },
    ], false, [765154, 765173, 765247]);

    const rounds = (await fetchLeagueData()).championships[0]!.rounds;
    expect(rounds.map((round) => round.id)).toEqual([765154, 765173, 765247, 765248, 765291, 765249]);
    expect(rounds.filter((round) => round.finished).map((round) => round.id)).toEqual([765154, 765173, 765247]);
    expect(rounds.filter((round) => !round.finished).map((round) => round.id)).toEqual([765248, 765291, 765249]);
  });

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