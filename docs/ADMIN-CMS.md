# Admin operations

The Worker uses `@neondatabase/serverless` with a pool scoped to each request.
Production requires `DATABASE_URL` for `milk_yeller_runtime`. The `migrations/`
directory documents the existing schema. The application reads and writes the
original tables directly. No migration, seed or owner connection is required.

Use existing accounts in `users`. Sign-in verifies the original password digest.
Five failed attempts lock the account for ten minutes. The HttpOnly session cookie
expires after eight hours. Configure `SESSION_SECRET` as a Worker secret. If absent,
the Worker uses `PAYLOAD_SECRET`. Rotating the active signing key invalidates all
sessions. Editing requests need a valid cookie and matching Origin.

The editor saves Markdown in the existing JSON columns. Opening an older post
converts Lexical to Markdown for editing. Review the preview before saving. Writes
replace the current row and its tags and sequence. The old version tables remain
historical records. The editor has no autosave or version restore.

`GET /api/health` executes `SELECT 1` and returns 200 or 503. The Worker disables
caching for the admin, API, RSS and sitemap. The production route binds the apex
domain. The www redirect also requires that hostname to reach the Worker.
