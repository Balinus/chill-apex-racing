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

- League data is fetched from JustRace in `src/lib/justrace.functions.ts` and saved in the Cloud table league_cache, refreshed hourly by the refresh-league-stats App Workflow; pages read only the saved copy (fetch inline only when empty) (fetchedAt shown in DataNote) — keeps pages fast without a database.
- Filter JustRace computer drivers inside `parseStandings`, before any positions or aggregates are calculated, so every standings, results and career view applies the same exclusion.
- Shared mobile navigation uses the existing Sheet and Button controls so the same six destinations remain accessible without a scrolling header.
