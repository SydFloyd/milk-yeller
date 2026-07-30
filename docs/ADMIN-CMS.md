# Payload CMS operations

Status: implemented. Payload runs inside the Next.js application, serves its editor
at `/admin`, stores structured content in Neon, and stores public web images in
Cloudflare R2.

## Identity and database roles

There are two independent kinds of identity:

| Identity              | What it does                                         | Where it exists            |
| --------------------- | ---------------------------------------------------- | -------------------------- |
| Payload user          | Human email/password login for `/admin`              | `users` collection in Neon |
| `milk_yeller_runtime` | Runs public reads and authenticated CMS reads/writes | Neon role, pooled URL      |
| `neondb_owner`        | Owns schema objects and runs committed migrations    | Neon role, direct URL      |
| `milk_yeller_user`    | Unused console-created legacy role                   | Neon role                  |
| `milk_yeller_admin`   | Unused console-created legacy role                   | Neon role                  |

The names `milk_yeller_user` and `milk_yeller_admin` do **not** correspond to Payload
visitors or administrators. Neon console-created roles inherit elevated
`neon_superuser` membership, so they are not used by this application and can be
removed after all saved connections have been checked.

Both the public website and `/admin` use the same `DATABASE_URL` for
`milk_yeller_runtime`. Payload authenticates the human and applies collection access
rules before issuing database queries. Logging into `/admin` does not change the
Postgres role.

The runtime role needs:

- `CONNECT` on the database and `USAGE` on `public`;
- `SELECT`, `INSERT`, `UPDATE`, and `DELETE` on Payload tables; and
- `USAGE` and `SELECT` on Payload sequences.

It must not own the database or schema and must not receive `CREATE`, `TRUNCATE`, or
migration privileges. Default privileges owned by `neondb_owner` grant the same
table and sequence permissions to future objects.

## Collection access

- Unauthenticated visitors can read published Articles and Photo collections.
- Drafts and versions require an authenticated Payload user.
- Media records and their descriptive metadata require authentication. Public pages
  resolve only the media attached to an already-published article or collection.
- Users and the admin interface require authentication after the first user exists.
- There is no visitor-facing write API or account-registration interface.

The server-only public data loaders override Media access only after applying both
`_status = published` and `publishedAt <= now` to the parent document.

## Environment boundaries

| Context                     | Neon connection                          | Purpose                                          |
| --------------------------- | ---------------------------------------- | ------------------------------------------------ |
| Local application           | `develop`, pooled `milk_yeller_runtime`  | Development and `/admin`                         |
| Vercel Preview              | `develop`, pooled `milk_yeller_runtime`  | Review branch code                               |
| Vercel Production           | production, pooled `milk_yeller_runtime` | Live website and `/admin`                        |
| Local develop migration     | `develop`, direct `neondb_owner`         | Apply a committed migration before previewing it |
| GitHub production migration | production, direct `neondb_owner`        | Manual pre-merge migration                       |

The direct production URL exists only in the GitHub secret
`DATABASE_MIGRATION_URL`. It must not be configured in Vercel. The local direct
`develop` URL can live in ignored `.env.local` as `DATABASE_MIGRATION_URL`, but the
Payload configuration reads `DATABASE_URL`; map the owner URL to that name only for
the migration process and set `PAYLOAD_MIGRATING=true` for that command.

`PAYLOAD_SECRET`, the R2 access key, and the R2 secret key are server-only. The R2
endpoint and public media URL are identifiers, not credentials. See `.env.example`
for the complete variable list.

## First-user bootstrap

Payload offers `/admin/create-first-user` only while its Users collection is empty.
That bootstrap route is intentionally public, so production must receive its first
owner before the new CMS routes are exposed. For each database:

1. apply the initial migration;
2. create the owner through the protected local app or the one-time
   `npm run payload:create-admin` command;
3. deploy or expose the application;
4. sign out and confirm the login screen appears; and
5. store the password in a password manager.

Production and `develop` require separate users. Do not use a Postgres credential on
the Payload login form.

The bootstrap command reads `PAYLOAD_ADMIN_EMAIL`, `PAYLOAD_ADMIN_NAME`, and
`PAYLOAD_ADMIN_PASSWORD` from the process, refuses to run if any user already
exists, and requires a password of at least 14 characters. Do not save these
variables in a committed file.

This is deliberately a single-owner CMS: normal APIs cannot create or delete users,
and an authenticated user can read and update only their own record. Password-reset
email is not configured, so keep recovery credentials secure.

## Starter-content seed

The seed is create-only by default and requires an explicit target:

```powershell
$env:PAYLOAD_SEED_TARGET = "development"
npm run payload:seed
Remove-Item Env:PAYLOAD_SEED_TARGET
```

Use `--overwrite` only when intentionally replacing edited starter records.
Production additionally requires `PAYLOAD_SEED_TARGET=production` and the
`--allow-production` flag.

## Generated and committed artifacts

Schema and editor changes may require regenerating:

```bash
npm run payload:types
npm run payload:importmap
npm run payload -- migrate:create
```

Commit `payload-types.ts`, the admin import map, and every file in `migrations/`.
Generated migrations are reviewed like application code; production does not use
Payload's development schema push.

See [VERCEL.md](VERCEL.md) for migration order and [MEDIA.md](MEDIA.md) for R2.
