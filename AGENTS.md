<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Fetch JustRace data in `src/lib/justrace/fetch.server.ts` and replace the entire persistent `league_cache` snapshot via the daily refresh-league-stats workflow; pages read the shared snapshot (bootstrap only if empty) and show fetchedAt in DataNote — visits must not scrape or retain stale server-memory copies.
- Keep only schedule details whose `ServerSchedule.SeasonId` matches the championship and whose ID is in `SeasonSchedules`, before numbering or aggregating rounds — JustRace also returns linked events and auto-created practice sessions.
- Abort a snapshot refresh on any upstream or storage failure — incomplete data must not replace the last successful snapshot or advance its update time.
- Filter JustRace computer drivers inside `parseStandings`, before any positions or aggregates are calculated, so every standings, results and career view applies the same exclusion.
- Shared mobile navigation uses the existing Sheet and Button controls so the same six destinations remain accessible without a scrolling header.

- Use shared JustRace status, count and time helpers across event, championship, car and track screens; use snapshot time for status consistency and never infer cancellation from missing results.
- Keep official qualifying time separate from the upstream server schedule, using the league's Montréal time-zone policy with daylight saving.
- Normalize contradictory DNS labels in parseStandings using lap evidence; preserve real DNS/DNF statuses and points.
- Normalize Hot Laps scoring through `justrace/stats.ts` on snapshot reads: average repeated sessions once per closed event, and exclude Hot Laps from race starts, wins and podiums; use upstream closing time rather than session results to determine completion.
