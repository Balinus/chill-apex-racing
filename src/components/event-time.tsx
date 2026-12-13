import { fmtDate, type Round } from "@/lib/justrace.functions";
import { qualifyingStart } from "@/lib/justrace/status";

export function EventTime({ round }: { round: Round }) {
  const qualifying = qualifyingStart(round);
  return <div className="text-sm normal-case tracking-normal text-muted-foreground">
    {qualifying ? <>
      <div>Qualifying starts: {fmtDate(qualifying, true)} · Montréal time</div>
      <div>Server opens: {fmtDate(round.start, true)}</div>
    </> : <div>{round.kind === "hotlap" ? "Hot Laps starts" : "JustRace schedule"}: {fmtDate(round.start, true)}</div>}
  </div>;
}