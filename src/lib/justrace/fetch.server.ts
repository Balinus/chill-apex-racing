import { assetUrl, parseStandings } from "./parse";
import { cleanCarDescription } from "./status";
import type { Championship, LeagueData, Round, Track, CarClass } from "../justrace.functions";

const API = "https://www.justrace.net/apiv3";
const SUBDOMAIN = "chillapexracing";

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: { Accept: "application/json" }, cache: "no-store" });
  if (!res.ok) throw new Error(`JustRace ${path} failed [${res.status}]: ${await res.text()}`);
  return res.json() as Promise<T>;
}

type RawSeason = {
  SeasonID: number; Name: string; GameId: number; Game: string; StartDate: string; EndDate: string;
  IsActive: boolean; PosterImage: string; SeasonConfiguration?: { PointSystems?: number[] };
};
type RawDetail = {
  ServerScheduleId: number; ScheduleStartTime: string; TotalRegistered: number; IsFinished: boolean;
  EventImage: string; TrackImage: string; SeasonSchedules: string;
  ServerSchedule: { SeasonId: number; TrackList: string; ClassList: string; QualifyDuration: number; RaceDuration: number; PracticeDuration?: number; ToDateTime?: string };
};
type RawTrack = { id: number; name: string; extra_data?: { translated_name?: string; city?: string; country?: string; length?: number } };
type RawClass = { value: number; name: string; translated_name?: string; description?: string };

export async function fetchLeagueData(): Promise<LeagueData> {
  const snapshotTime = Date.now();
  const community = await get<{
    CommunityId: number; Name: string; DescHtmlContent: string; DiscordUrl: string; PrimaryLogoUrl: string;
  }>(`/community/api/GetCommunityBySubdomain/${SUBDOMAIN}`);

  const [seasons, rawTracks, rawClasses] = await Promise.all([
    get<RawSeason[]>(`/season/api/GetCommunitySeasons/${community.CommunityId}`),
    get<RawTrack[]>(`/refdata/api/GetAms2Tracks`),
    get<RawClass[]>(`/refdata/api/GetAms2Classes`),
  ]);

  const trackMap = new Map(rawTracks.map((t) => [String(t.id), t]));
  const classMap = new Map(rawClasses.map((c) => [String(c.value), c]));
  const trackName = (id: string) => trackMap.get(id)?.extra_data?.translated_name ?? trackMap.get(id)?.name ?? "Unknown track";
  const className = (ids: string) =>
    ids.split(/[,|]/).filter(Boolean).map((id) => classMap.get(id)?.translated_name ?? classMap.get(id)?.name ?? "Unknown").join(", ");

  const championships: Championship[] = await Promise.all(
    seasons.map(async (s) => {
      const [sched, standings] = await Promise.all([
        get<{ ServerScheduleDetails: RawDetail[] }>(`/season/api/GetSeasonSchedules/${s.SeasonID}/${s.GameId}/false/false`),
        get<Record<string, unknown>[]>(`/season/api/GetSeasonStandings/${s.SeasonID}/${s.GameId}/0`),
      ]);
      const parsed = parseStandings(standings);
      const ran = new Set(parsed.flatMap((r) => r.races.map((x) => x.scheduleId)));
      // SeasonSchedules is JustRace's authoritative list of championship races;
      // the details response also contains their automatically created practice sessions.
      const championshipRoundIds = new Set(
        sched.ServerScheduleDetails.flatMap((d) => d.SeasonSchedules.split("|").filter(Boolean)),
      );
      // JustRace can also return linked/cloned events owned by a different season.
      const details = sched.ServerScheduleDetails
        .filter((d) => d.ServerSchedule.SeasonId === s.SeasonID && championshipRoundIds.has(String(d.ServerScheduleId)))
        .sort((a, b) => a.ScheduleStartTime.localeCompare(b.ScheduleStartTime));
      const rounds: Round[] = details.map((d, i) => ({
        id: d.ServerScheduleId,
        championshipId: s.SeasonID,
        championship: s.Name,
        round: i + 1,
        totalRounds: details.length,
        start: d.ScheduleStartTime,
        trackId: d.ServerSchedule.TrackList,
        track: trackName(d.ServerSchedule.TrackList),
        carClass: className(d.ServerSchedule.ClassList),
        qualifyMins: d.ServerSchedule.QualifyDuration,
        raceMins: d.ServerSchedule.RaceDuration,
        kind: /hot\s*laps?/i.test(s.Name) && d.ServerSchedule.QualifyDuration === 0 && d.ServerSchedule.RaceDuration === 0 ? "hotlap" : "race",
        practiceMins: d.ServerSchedule.PracticeDuration ?? 0,
        registered: d.TotalRegistered,
        image: assetUrl(d.EventImage),
        trackImage: assetUrl(d.TrackImage),
        // A completed practice session does not close an ongoing Hot Laps event.
        finished: /hot\s*laps?/i.test(s.Name) && d.ServerSchedule.QualifyDuration === 0 && d.ServerSchedule.RaceDuration === 0
          ? (d.ServerSchedule.ToDateTime && Date.parse(d.ServerSchedule.ToDateTime) > 0
            ? Date.parse(d.ServerSchedule.ToDateTime) <= snapshotTime && (d.IsFinished || ran.has(d.ServerScheduleId))
            : Boolean(d.IsFinished))
          : d.IsFinished || ran.has(d.ServerScheduleId),
      }));
      return {
        id: s.SeasonID, name: s.Name, game: s.Game, start: s.StartDate, end: s.EndDate,
        active: s.IsActive && new Date(s.EndDate).getTime() > Date.now() - 86400000,
        poster: assetUrl(s.PosterImage), pointSystem: s.SeasonConfiguration?.PointSystems ?? [],
        rounds, standings: parsed,
      };
    }),
  );
  championships.sort((a, b) => b.start.localeCompare(a.start));

  const allRounds = championships.flatMap((c) => c.rounds);
  const trackCount = new Map<string, number>();
  const classCount = new Map<string, number>();
  for (const r of allRounds) trackCount.set(r.trackId, (trackCount.get(r.trackId) ?? 0) + 1);
  for (const d of championships.flatMap((c) => c.rounds)) classCount.set(d.carClass, (classCount.get(d.carClass) ?? 0) + 1);

  const tracks: Track[] = [...trackCount].map(([id, n]) => {
    const t = trackMap.get(id);
    return { id, name: trackName(id), city: t?.extra_data?.city ?? "", country: t?.extra_data?.country ?? "", length: t?.extra_data?.length ?? 0, rounds: n };
  }).sort((a, b) => b.rounds - a.rounds || a.name.localeCompare(b.name));

  const classes: CarClass[] = [...classCount].map(([name, n]) => {
    const c = rawClasses.find((x) => (x.translated_name ?? x.name) === name);
    return { id: c ? String(c.value) : name, name, description: cleanCarDescription(c?.description ?? ""), rounds: n };
  }).filter((c) => c.id !== "0" && !/^choose (?:class \/ )?car on join$/i.test(c.name)).sort((a, b) => b.rounds - a.rounds);

  return {
    name: community.Name,
    description: community.DescHtmlContent.replace(/<[^>]+>/g, "").trim(),
    logo: assetUrl(community.PrimaryLogoUrl),
    discordUrl: community.DiscordUrl,
    championships, tracks, classes,
    fetchedAt: new Date().toISOString(),
  };
}

export async function refreshLeagueCache() {
  const { writeCache } = await import("./cache.server");
  const fresh = await fetchLeagueData();
  await writeCache(fresh, fresh.fetchedAt);
  return fresh;
}
