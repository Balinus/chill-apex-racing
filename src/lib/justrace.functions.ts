import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import type { StandingRow } from "./justrace/parse";


export type Round = {
  id: number;
  championshipId: number;
  championship: string;
  round: number;
  totalRounds: number;
  start: string;
  trackId: string;
  track: string;
  carClass: string;
  qualifyMins: number;
  raceMins: number;
  registered: number;
  image: string | null;
  trackImage: string | null;
  finished: boolean;
};

export type Championship = {
  id: number;
  name: string;
  game: string;
  start: string;
  end: string;
  active: boolean;
  poster: string | null;
  pointSystem: number[];
  rounds: Round[];
  standings: StandingRow[];
};

export type Track = { id: string; name: string; city: string; country: string; length: number; rounds: number };
export type CarClass = { id: string; name: string; description: string; rounds: number };

export type LeagueData = {
  name: string;
  description: string;
  logo: string | null;
  discordUrl: string;
  championships: Championship[];
  tracks: Track[];
  classes: CarClass[];
  fetchedAt: string;
};


const CACHE_MS = 5 * 60_000; // in-memory copy; the saved copy is refreshed hourly in the background
let cached: { at: number; data: Promise<LeagueData> } | null = null;

export const getLeagueData = createServerFn({ method: "GET" }).handler(async (): Promise<LeagueData> => {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.data;
  const entry = { at: Date.now(), data: loadLeagueData() };
  cached = entry;
  entry.data.catch(() => { if (cached === entry) cached = null; });
  return entry.data;
});

async function loadLeagueData(): Promise<LeagueData> {
  const { readCache } = await import("./justrace/cache.server");
  const stored = await readCache<LeagueData>();
  // The hourly background workflow keeps this fresh; only fetch inline when nothing is saved yet.
  if (stored) return stored.data;
  const { refreshLeagueCache } = await import("./justrace/fetch.server");
  return refreshLeagueCache();
}


export const leagueQuery = queryOptions({
  queryKey: ["league"],
  queryFn: () => getLeagueData(),
  staleTime: 60 * 60_000,
});

export type Driver = {
  id: string; name: string; realName: string; country: string;
  starts: number; wins: number; podiums: number; points: number; titles: number;
  history: { championshipId: number; championship: string; position: number; points: number; starts: number }[];
};

export function buildDrivers(data: LeagueData): Driver[] {
  const map = new Map<string, Driver>();
  for (const c of data.championships) {
    const done = c.rounds.length > 0 && c.rounds.every((r) => r.finished);
    c.standings.forEach((s, i) => {
      const d = map.get(s.driverId) ?? {
        id: s.driverId, name: s.name, realName: s.realName, country: s.country,
        starts: 0, wins: 0, podiums: 0, points: 0, titles: 0, history: [],
      };
      d.starts += s.races.length;
      d.wins += s.races.filter((r) => r.position === 1).length;
      d.podiums += s.races.filter((r) => r.position >= 1 && r.position <= 3).length;
      d.points += s.total;
      if (done && i === 0 && s.total > 0) d.titles += 1;
      d.history.push({ championshipId: c.id, championship: c.name, position: i + 1, points: s.total, starts: s.races.length });
      map.set(s.driverId, d);
    });
  }
  return [...map.values()].sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
}

export const fmtDate = (iso: string, withTime = false) =>
  new Date(iso).toLocaleString("en-CA", {
    day: "2-digit", month: "short", year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit", timeZone: "America/Toronto", timeZoneName: "short" } : {}),
  });

export const fmtUpdated = (iso: string) => {
  const d = new Date(iso);
  const date = d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
  const time = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "UTC" });
  return `${date} at ${time} UTC`;
};
