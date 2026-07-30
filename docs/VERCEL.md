# Vercel and database releases

The application is a native Next.js project. It does not need a `vercel.json` file or
a custom output directory. Vercel deploys `main` to production and other branches as
previews.

## Environment variables

Configure Vercel variables by environment rather than sharing database URLs:

| Variable                     | Preview                                              | Production                                            |
| ---------------------------- | ---------------------------------------------------- | ----------------------------------------------------- |
| `DATABASE_URL`               | pooled `milk_yeller_runtime` URL from Neon `develop` | pooled `milk_yeller_runtime` URL from Neon production |
| `PAYLOAD_SECRET`             | a long random preview secret                         | a different long random production secret             |
| `NEXT_PUBLIC_SERVER_URL`     | leave unset so `VERCEL_URL` is used                  | `https://milk-yeller.com`                             |
| `R2_BUCKET`                  | `milk-yeller`                                        | `milk-yeller`                                         |
| `R2_ENDPOINT`                | account-level S3 API endpoint                        | same                                                  |
| `R2_ACCESS_KEY_ID`           | bucket-scoped key                                    | bucket-scoped key                                     |
| `R2_SECRET_ACCESS_KEY`       | bucket-scoped secret                                 | bucket-scoped secret                                  |
| `R2_PUBLIC_URL`              | `https://media.milk-yeller.com`                      | same                                                  |
| `NEXT_PUBLIC_MEDIA_BASE_URL` | `https://media.milk-yeller.com`                      | same                                                  |

The current setup shares one public R2 bucket across environments. Treat object keys
as global: avoid replacing or deleting production media while experimenting in a
preview. If preview media work becomes frequent, create a separate development
bucket and token.

Do **not** add `DATABASE_MIGRATION_URL` to Vercel. Builds and serverless requests must
never have the owner connection.

## Normal content changes

Publishing an article or photo collection in production `/admin` writes directly to
the production database and needs no Git commit or Vercel deployment. Code-only
changes follow the normal branch, pull request, and merge flow.

## Schema changes

Payload schema changes require a committed migration. The intended sequence is:

1. Change the Payload collection or field configuration.
2. Generate a migration:

   ```bash
   npm run payload -- migrate:create
   ```

3. Review the SQL in `migrations/` and regenerate types/import maps when applicable.
4. Apply the migration to the Neon `develop` branch using its direct
   `neondb_owner` URL mapped to `DATABASE_URL` for that process.
5. Run the app against the pooled `milk_yeller_runtime` develop URL, seed only when
   intentionally importing starter content with `PAYLOAD_SEED_TARGET=development`,
   and run `npm run check`.
6. Push the branch and review its Vercel preview.
7. Before merging, manually run **Payload production migration** in GitHub Actions,
   selecting the trusted branch that contains the migration and entering the exact
   confirmation text.
8. Confirm the migration job succeeds, then merge. Vercel can now deploy code whose
   required schema already exists.

The workflow is deliberately manual and has no `push` trigger. A GitHub Action that
starts on a push to `main` would race Vercel rather than gate it.

Only dispatch production migrations from an owner-controlled branch that has been
reviewed. The job checks out and executes that branch's code with the production
migration secret.

### Running a develop migration locally

Payload reads `DATABASE_URL`, while `.env.local` keeps the direct owner URL under
`DATABASE_MIGRATION_URL` to prevent accidental runtime use. Start a separate shell,
assign that value to `DATABASE_URL` in that process, then run the migration. In
PowerShell:

```powershell
$env:DATABASE_URL = (
  Get-Content .env.local |
    Where-Object { $_ -like "DATABASE_MIGRATION_URL=*" }
) -replace "^DATABASE_MIGRATION_URL=", ""
$env:PAYLOAD_MIGRATING = "true"

npm run payload -- migrate:status
npm run payload:migrate
npm run payload -- migrate:status

Remove-Item Env:DATABASE_URL
Remove-Item Env:PAYLOAD_MIGRATING
```

Close that shell before starting the app again. Do not edit the normal runtime value
to the owner URL and do not run a production URL from a development server.

### Initial workflow bootstrap

GitHub only dispatches a `workflow_dispatch` file that already exists on the default
branch. For the first Payload release, either:

- land the migration workflow on `main` first, then dispatch it while selecting the
  Payload feature branch; or
- run the reviewed initial migration locally against the production direct owner URL.

After this bootstrap, use the manual workflow for production.

### Backward compatibility

Pre-merge migrations run while the old production application is still serving
traffic. Keep them backward-compatible: add new tables/columns first, deploy code
that can use them, and remove old structures only in a later release. Split a
destructive change into expand, backfill, and contract migrations.

## First production deployment

Before merging the first CMS deployment:

1. apply the production migration;
2. seed the starter content with the restricted production runtime URL,
   `PAYLOAD_SEED_TARGET=production`, and `--allow-production`;
3. run `npm run payload:create-admin` against that same production runtime URL using
   owner credentials supplied only through the current shell;
4. verify the production Users collection contains exactly one owner; and
5. merge and let Vercel deploy.

After deployment, sign in at `https://milk-yeller.com/admin`, confirm the imported
articles, photo collections, and image URLs, check the public writing, photography,
RSS, sitemap, and archive routes, then sign out and verify `/admin` shows the login
screen.

The first Payload user is an application account, not a Neon role.
