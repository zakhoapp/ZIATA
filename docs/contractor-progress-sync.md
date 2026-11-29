# ZIATA — Contractor project progress from Google Sheets

**Live contractor portal:** https://zakhoapp.github.io/ZIATA/contractor-portal.html

## Flow
- Source: Google Sheets tab `ALL`, columns F (project code), H (company), I (completion %).
- Existing Apps Script Web App: `doGet?ziata=projects` returns JSON (version 4).
- Supabase Edge Function `ziata-contractor-progress-sync`: gets the published API, normalizes unique codes, safely collapses identical duplicate code rows, skips conflicting duplicate codes, and calls a service-role-only RPC.
- PostgreSQL `ziata_sync_progress_from_sheet(jsonb)`: updates **only** `progress_percent` and `progress_updated_at` on AA projects with an exact matching code and company. It never modifies project contract amounts or membership.
- `pg_cron` job `ziata-contractor-sheet-progress-every-5-minutes` runs on `*/5 * * * *` and securely calls the Edge Function. Credentials are held in RLS-protected database table `ziata_sheet_progress_cron_secret` and are never sent to browsers.
- Contractor portal uses `ziata_contractor_my_projects_v2()`, which includes progress fields and respects enabled membership and active company. The page also requests throttled sync and refreshes itself at five-minute intervals while visible.

## Status semantics
- 0 = 0% (not completed)
- 1–99 = in progress
- 100 = complete
- NULL = no known completion data; display “نەهاتیە تۆمارکرن” instead of guessing 0%

## Initial verification (2026-11-29)
- Supabase AA projects: 264.
- 263 AA projects received progress from the public sheet.
- Code `145-2023` occurs twice **identically** in the sheet; safely deduplicated.
- Code `210-2024` has no matching row in the public API; left NULL intentionally.
- Edge Function: HTTP 200 / 263 matches. Cron job active; first scheduled run succeeded.
- `anon` cannot execute contractor project RPC; progress sync RPC executable by service role only.

## Troubleshooting
1. Check `select jobname,schedule,active from cron.job where jobname='ziata-contractor-sheet-progress-every-5-minutes';`.
2. Check `select last_success_at,synced_count from public.ziata_sheet_progress_sync_state;`.
3. If progress is NULL for a project, verify exact project code and company in `ALL` versus `ziata_advance_projects`. Do not use fuzzy matching to force an update.
4. Google Apps Script caches the source up to five minutes, so edits may take an additional sync interval to appear.
5. The original AA/AR catalogue Apps Script sync remains independent; this new job updates progress only.
