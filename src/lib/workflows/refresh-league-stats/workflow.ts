import { createWorkflow } from "@lovable.dev/workflows-sdk";

export const refreshLeagueStats = createWorkflow({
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
