import { type Round } from "@/lib/justrace.functions";
import { qualifyingStart } from "@/lib/justrace/status";

const scheduledTime = (iso: string) => new Intl.DateTimeFormat("en-CA", {
  weekday: "long", day: "2-digit", month: "short", year: "numeric",
  hour: "2-digit", minute: "2-digit", timeZone: "America/Toronto", timeZoneName: "short",
}).format(new Date(iso));

export function EventTime({ round }: { round: Round }) {
  const qualifying = qualifyingStart(round);
  return <div className="text-sm normal-case tracking-normal text-muted-foreground">
    {qualifying ? <>
      <div>Qualifying starts: {scheduledTime(qualifying)} · Montréal time</div>
      <div>Server opens: {scheduledTime(round.start)}</div>
    </> : <div>{round.kind === "hotlap" ? "Hot Laps starts" : "Server opens (JustRace schedule)"}: {scheduledTime(round.start)} · Montréal time</div>}
  </div>;
}