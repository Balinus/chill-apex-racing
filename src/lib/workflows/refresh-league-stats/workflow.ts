import { createWorkflow } from "@lovable.dev/workflows-sdk";

const refreshLeagueStatsV1 = createWorkflow({
  id: "refresh-league-stats",
  version: "v1",
  description: "Refreshes the saved league stats from JustRace every hour so visitors always see recent results without waiting.",
}).handler(async (ctx) => {
  const fetchedAt = await ctx.step("refresh-stats", async () => {
    const { refreshLeagueCache } = await import("@/lib/justrace/fetch.server");
    return (await refreshLeagueCache()).fetchedAt;
  }, {
    timeout: 120000,
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 30000 },
    meta: {
      title: "Refresh league stats",
      description: `Downloads the latest championships, events, standings, tracks and cars from chillapexracing.justrace.net and replaces the saved copy the site shows.
- Leaves out computer (AI) drivers.
- If JustRace cannot be reached, the site keeps showing the previous saved stats.`,
    },
  });
  return { fetchedAt };
});

export const refreshLeagueStats = createWorkflow({
  id: "refresh-league-stats",
  version: "v2",
  description: "Replaces the saved JustRace championships, events and driver statistics once a day without making visitors wait.",
}).previousVersions([refreshLeagueStatsV1]).handler(async (ctx) => {
  const fetchedAt = await ctx.step("refresh-stats", async () => {
    const { refreshLeagueCache } = await import("@/lib/justrace/fetch.server");
    return (await refreshLeagueCache()).fetchedAt;
  }, {
    timeout: 120000,
    retry: { maxAttempts: 3, backoff: "exponential", baseMs: 30000 },
    meta: {
      title: "Update saved league data",
      description: `Downloads the current league data from chillapexracing.justrace.net and replaces the shared saved copy.
- Includes additions, edits and removals instead of appending to old event lists.
- Only lists events belonging to their own championship, excluding linked events from other championships.
- Leaves out computer (AI) drivers.
- Keeps the previous saved data and update time if any download or save fails.`,
    },
  });
  return { fetchedAt };
});
