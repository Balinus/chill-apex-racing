import type { Championship, LeagueData } from "../justrace.functions";
import type { StandingRow } from "./parse";

/** Hot Laps sessions are provisional until the event closes, not separate races. */
export function scoringStandings(c: Pick<Championship, "rounds" | "standings">): StandingRow[] {
  const rounds = new Map(c.rounds.map((r) => [r.id, r]));
  return c.standings.map((s) => {
    const hotLaps = new Map<number, typeof s.races>();
    const races = s.races.filter((entry) => {
      if (rounds.get(entry.scheduleId)?.kind !== "hotlap") return true;
      const sessions = hotLaps.get(entry.scheduleId) ?? [];
      sessions.push(entry);
      hotLaps.set(entry.scheduleId, sessions);
      return false;
    });
    for (const [id, sessions] of hotLaps) {
      const latest = sessions.reduce((a, b) => a.sessionId > b.sessionId ? a : b);
      // JustRace Hot Laps uses TakeAverage: one event score, not the sum of attempts.
      races.push({ ...latest, points: rounds.get(id)?.finished
        ? sessions.reduce((total, e) => total + e.points, 0) / sessions.length : 0 });
    }
    return { ...s, races, total: races.reduce((total, e) => total + e.points, 0) };
  }).sort((a, b) => b.total - a.total || a.name.localeCompare(b.name));
}

export function scoringLeague(data: LeagueData): LeagueData {
  return { ...data, championships: data.championships.map((c) => ({ ...c, standings: scoringStandings(c) })) };
}