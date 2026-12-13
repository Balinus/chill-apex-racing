import type { Round } from "@/lib/justrace.functions";
import { raceCounts } from "@/lib/justrace/status";
import { Badge } from "./site";

export function EventCounts({ rounds, fetchedAt }: { rounds: Round[]; fetchedAt: string }) {
  const counts = raceCounts(rounds, fetchedAt);
  return <div className="flex flex-wrap gap-2">
    <Badge tone="primary">{counts.completed} completed races</Badge>
    <Badge>{counts.scheduled} scheduled races</Badge>
    {counts.hotLaps > 0 && <Badge>{counts.hotLaps} Hot Laps events</Badge>}
    {counts.noResults > 0 && <Badge>{counts.noResults} past events without results</Badge>}
  </div>;
}