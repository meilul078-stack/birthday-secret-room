# Free daily read quota recovery

On December 9, 2026, the production D1 API explicitly reported that the account's free daily row-read limit had been exceeded. The user chose to retain the free plan and wait for the December 10 reset at 08:00 Asia/Shanghai (00:00 UTC).

## First phase: no database changes

Use a composite indexed range for cursor pages instead of re-scanning earlier entries. Avoid the redundant whole-table count during slot allocation. Explain quota failures and provide the next reset time without retrying SQL, changing the billing plan, or exposing database errors. The 2000-note capacity, author permissions, versions, soft deletion and frontend behavior remain unchanged.

## Second phase: prepared, not enabled in production

`0006_note_counters.sql` adds exact total and per-page counters with atomic triggers and an index for available pages. It never changes an original notes/cakes row. Production `NOTES_COUNTERS_ENABLED` stays `false` until the migration has succeeded and counter consistency has been verified. Local tests use both legacy and counter modes.

After D1 queries become available:

1. Check health and create a fresh private production backup.
2. Apply pending migrations.
3. Verify `guestbook_totals.total` and every `guestbook_pages.count` equal the active-note aggregates; verify all original rows remain.
4. Set production `NOTES_COUNTERS_ENABLED` to `true` and deploy.
5. Verify create/read/owner-edit/foreign-edit rejection/version conflict/delete, then remove the temporary verification note.

Publishing the source or deploying the first phase does not restore an exhausted daily allowance or enable the second phase. No automatic future deployment is scheduled.

Future capacity migrations must also extend the `guestbook_pages` range and rows and preserve counter triggers; the older table-replacement capacity migrations alone are insufficient after counters are enabled.
