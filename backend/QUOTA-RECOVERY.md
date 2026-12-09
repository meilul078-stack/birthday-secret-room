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

## Temporary public reading during the outage

A fresh D1 export succeeded even though query reads were quota-blocked. `scripts/prepare-readonly-notes.py` strips every owner field and deleted row and writes a private Wrangler build configuration outside this repository. The deployed Worker can use its compiled public-only snapshot after an actual quota error. Cursor batches remain 24 notes; all ownership flags are false and writes remain blocked. A warm isolate avoids further D1 queries during this outage. The snapshot becomes unavailable at the next UTC midnight; it cannot be used as a permanent archive or served past that reset. A normal deployment without the private define also removes it. Neither the export nor generated configuration belongs in Git or the public frontend package.

The user's requested frontend keeps the existing water, boats and both controls. Only the composer displays the quota explanation at its lower left. It never acknowledges an unsaved draft, and it refreshes live state at the reset. The snapshot is a reading fallback, not a database restore or a billing-plan change.

Future capacity migrations must also extend the `guestbook_pages` range and rows and preserve counter triggers; the older table-replacement capacity migrations alone are insufficient after counters are enabled.
