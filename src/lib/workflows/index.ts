import { daily, defineSchedule, registerWorkflows } from "@lovable.dev/workflows-sdk";
import { refreshLeagueStats } from "./refresh-league-stats/workflow";

const dailyRefresh = defineSchedule({
  id: "daily-league-stats", workflow: refreshLeagueStats,
  cadence: daily({ at: [6] }), timeZone: "UTC", input: {}, overlapPolicy: "skip", enabled: true,
});

export default registerWorkflows({ workflows: [refreshLeagueStats], triggers: [dailyRefresh] });
