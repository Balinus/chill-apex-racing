import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { leagueQuery } from "@/lib/justrace.functions";
import { DataNote, Empty, Page, PageHeader } from "@/components/site";
import { EventCounts } from "@/components/event-counts";

export const Route = createFileRoute("/cars")({
  head: () => ({
    meta: [
      { title: "Cars — Chill Apex Racing" },
      { name: "description", content: "Car classes raced in Chill Apex Racing championships." },
      { property: "og:title", content: "Cars — Chill Apex Racing" },
      { property: "og:description", content: "The cars and classes we race with." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(leagueQuery),
  component: Cars,
});

function Cars() {
  const { data } = useSuspenseQuery(leagueQuery);
  return (
    <>
      <PageHeader title="Cars" subtitle="The car classes we've raced with." />
      <Page>
        {data.classes.length === 0 ? <Empty>No cars yet.</Empty> : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.classes.map((c) => (
              <div key={c.id} className="border-l-4 border-l-primary border-y border-r bg-card p-5 shadow-panel">
                <h2 className="font-display text-3xl tracking-wide">{c.name}</h2>
                {c.description && <p className="mt-2 text-sm text-muted-foreground">{c.description}</p>}
                <div className="mt-4"><EventCounts rounds={data.championships.flatMap((championship) => championship.rounds).filter((r) => r.carClass === c.name)} fetchedAt={data.fetchedAt} /></div>
              </div>
            ))}
          </div>
        )}
        <DataNote />
      </Page>
    </>
  );
}
