import type { Championship, LeagueData, Round } from "../justrace.functions";

/** Use the same snapshot status as Events, with a current-time guard for old snapshots. */
export function upcomingRaces(data: LeagueData, checkedAt: string) {
  return data.championships.flatMap((c) => c.rounds)
    .filter((r) => r.kind !== "hotlap" && eventStatus(r, data.fetchedAt) === "Upcoming"
      && Date.parse(r.start) > Date.parse(checkedAt))
    .sort((a, b) => a.start.localeCompare(b.start) || a.id - b.id);
}

export function nextRace(data: LeagueData, checkedAt: string) {
  return upcomingRaces(data, checkedAt)[0] ?? null;
}

// Use the snapshot time so every screen agrees without starting another scrape.
export function eventStatus(r: Pick<Round, "finished" | "start">, fetchedAt: string) {
  if (r.finished) return "Completed";
  return Date.parse(r.start) <= Date.parse(fetchedAt) ? "No results" : "Upcoming";
}

export function championshipStatus(c: Pick<Championship, "start" | "end" | "active">, fetchedAt: string) {
  if (Date.parse(c.start) > Date.parse(fetchedAt)) return "Upcoming";
  return c.active && Date.parse(c.end) >= Date.parse(fetchedAt) ? "Active" : "Finished";
}

export function eventKind(r: Pick<Round, "kind">) {
  return r.kind === "hotlap" ? "Hot Laps" : "Race";
}

export function raceCounts(rounds: Round[], fetchedAt: string) {
  return {
    completed: rounds.filter((r) => r.kind !== "hotlap" && r.finished).length,
    scheduled: rounds.filter((r) => r.kind !== "hotlap" && eventStatus(r, fetchedAt) === "Upcoming").length,
    hotLaps: rounds.filter((r) => r.kind === "hotlap").length,
    noResults: rounds.filter((r) => r.kind !== "hotlap" && eventStatus(r, fetchedAt) === "No results").length,
  };
}

export function cleanCarDescription(description: string) {
  return description.split(",").map((name) => name.trim())
    .filter((name) => name && !/^choose (?:class \/ )?car on join$/i.test(name)).join(", ");
}

/** Official World Tour qualifying is 08:45 Montréal, independent of server opening. */
export function qualifyingStart(r: Pick<Round, "championship" | "start" | "kind">) {
  if (r.kind === "hotlap" || !/^World Tour Events\b/i.test(r.championship)) return null;
  const zone = "America/Toronto";
  const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(new Date(r.start));
  const part = (type: string) => dateParts.find((p) => p.type === type)?.value;
  const date = `${part("year")}-${part("month")}-${part("day")}`;
  // Noon UTC is safely on the same local day; shortOffset accounts for DST.
  const offsetText = new Intl.DateTimeFormat("en", { timeZone: zone, timeZoneName: "shortOffset" })
    .formatToParts(new Date(`${date}T12:00:00Z`)).find((p) => p.type === "timeZoneName")?.value ?? "GMT";
  const offset = Number(offsetText.replace("GMT", "")) || 0;
  return new Date(Date.parse(`${date}T08:45:00Z`) - offset * 60 * 60_000).toISOString();
}