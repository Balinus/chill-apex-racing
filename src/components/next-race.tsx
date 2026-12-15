import { Link, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowRight } from "lucide-react";
import { leagueQuery } from "@/lib/justrace.functions";
import { nextRace } from "@/lib/justrace/status";
import { EventTime } from "./event-time";
import { JUSTRACE_URL } from "./site";
import { Button } from "./ui/button";

export function NextRaceFailure() {
  const router = useRouter();
  return <div className="border-l-4 border-teal bg-card p-4" role="status">
    <p className="text-sm">Race details couldn’t load. Please try again.</p>
    <div className="mt-3 flex flex-wrap items-center gap-4">
      <Button variant="outline" onClick={() => router.invalidate()}>Retry</Button>
      <a href={`${JUSTRACE_URL}/en/events`} target="_blank" rel="noreferrer" className="text-sm font-semibold text-primary underline">Open JustRace calendar</a>
    </div>
  </div>;
}

export function NextRace({ checkedAt }: { checkedAt: string }) {
  const { data } = useSuspenseQuery(leagueQuery);
  const r = nextRace(data, checkedAt);
  const c = r && data.championships.find((championship) => championship.id === r.championshipId);
  return <section aria-label="Next race" className="border-l-4 border-teal bg-card p-4">
    <h2 className="font-display text-3xl font-bold uppercase italic">Next race</h2>
    {r ? <>
      <p className="mt-2 text-sm text-reading">{c && /^(AMS2|Automobilista\s*2)$/i.test(c.game) ? "Automobilista 2 · " : ""}{r.championship} · Round {r.round}</p>
      <h3 className="mt-1 font-display text-2xl font-semibold">{r.track}</h3>
      <p className="mb-2 text-sm font-semibold">{r.carClass}</p>
      <EventTime round={r} />
      <Button asChild className="clip-panel mt-4 h-[54px] w-full max-w-[320px] rounded-none font-mono text-sm font-semibold uppercase shadow-none">
        <Link to="/events/$id" params={{ id: String(r.id) }}>View race & entry <ArrowRight /></Link>
      </Button>
      <Link to="/events" className="mt-3 block w-fit text-sm font-semibold text-primary underline">All events</Link>
    </> : <>
      <p className="mt-2 text-sm text-reading">No scheduled race right now.</p>
      <Button asChild className="clip-panel mt-4 h-[54px] w-full max-w-[320px] rounded-none font-mono text-sm font-semibold uppercase shadow-none">
        <Link to="/events">See all events <ArrowRight /></Link>
      </Button>
    </>}
  </section>;
}