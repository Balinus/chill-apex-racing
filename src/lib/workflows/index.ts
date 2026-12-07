import { defineSchedule, hourly, registerWorkflows } from "@lovable.dev/workflows-sdk";
import { refreshLeagueStats } from "./refresh-league-stats/workflow";

const hourlyRefresh = defineSchedule({
  id: "hourly-league-stats", workflow: refreshLeagueStats,
  cadence: hourly(), timeZone: "UTC", input: {}, overlapPolicy: "skip", enabled: true,
});

export default registerWorkflows({ workflows: [refreshLeagueStats], triggers: [hourlyRefresh] });
