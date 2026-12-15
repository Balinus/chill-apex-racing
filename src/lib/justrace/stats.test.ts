import { describe, expect, it } from "vitest";
import { buildDrivers, type Championship, type LeagueData, type Round } from "../justrace.functions";
import { scoringLeague, scoringStandings } from "./stats";
import type { RaceEntry } from "./parse";

const round = (id: number, kind: "race" | "hotlap", finished: boolean): Round => ({
  id, kind, finished, championshipId: 1, championship: "Test", round: id, totalRounds: 2,
  start: "2026-12-14T18:45:00Z", trackId: "track", track: "Track", carClass: "GT5",
  qualifyMins: 0, raceMins: 0, registered: 1, image: null, trackImage: null,
});
const entry = (scheduleId: number, sessionId: number, points: number): RaceEntry => ({
  scheduleId, sessionId, points, position: 1, qualifyPosition: 0, finishStatus: "Finished",
  laps: 29, hasRun: true, voided: false,
});
const championship = (finished: boolean): Championship => ({
  id: 1, name: "Test", game: "AMS2", start: "2026-12-01", end: "2027-01-01", active: true,
  poster: null, pointSystem: [], rounds: [round(1, "race", true), round(2, "hotlap", finished)],
  standings: [{ driverId: "human", name: "Human", realName: "", country: "ca", total: 55,
    races: [entry(1, 1, 25), entry(2, 2, 10), entry(2, 3, 10), entry(2, 4, 10)] }],
});
const league = (finished: boolean): LeagueData => ({
  name: "Test", description: "", logo: null, discordUrl: "", championships: [championship(finished)],
  tracks: [], classes: [], fetchedAt: "2026-12-15T19:07:00Z",
});

describe("Hot Laps driver statistics", () => {
  it("never counts Hot Laps sessions as race starts, wins or podiums", () => {
    for (const finished of [false, true]) {
      const driver = buildDrivers(league(finished))[0]!;
      expect([driver.starts, driver.wins, driver.podiums, driver.history[0]!.starts]).toEqual([1, 1, 1, 1]);
    }
  });
  it("excludes points from unfinished Hot Laps events in standings and career totals", () => {
    expect(scoringStandings(championship(false))[0]!.total).toBe(25);
    expect(buildDrivers(league(false))[0]!.points).toBe(25);
    expect(buildDrivers(league(false))[0]!.history[0]!.points).toBe(25);
  });
  it("counts a finished Hot Laps event once using JustRace's average, not the sum of sessions", () => {
    const c = championship(true);
    c.standings[0]!.races[2]!.points = 8;
    c.standings[0]!.races[3]!.points = 6;
    const standings = scoringStandings(c);
    expect(standings[0]!.total).toBe(33);
    expect(standings[0]!.races.filter((e) => e.scheduleId === 2)).toHaveLength(1);
  });
  it("keeps normalization stable when the driver screen reads a normalized snapshot", () => {
    expect(buildDrivers(scoringLeague(league(true)))[0]!.points).toBe(35);
    expect(scoringLeague(scoringLeague(league(false)))).toEqual(scoringLeague(league(false)));
  });
});