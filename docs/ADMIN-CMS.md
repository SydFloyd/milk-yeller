# Admin CMS plan

Status: planned; the current public site still reads `content/**/*.mdx`.

## Direction

Use Payload CMS in this Next.js application:

- Payload's generated `/admin` interface for the single author
- a dedicated Neon Postgres database for content, users, drafts, and versions
- Cloudflare R2 for public, export-ready web photographs
- native Vercel deployment for the Next.js application

This replaces YAML/frontmatter maintenance with forms while preserving the site's
simple public design.

## Editing model

The admin will provide:

- **Articles** with title, slug, description, publication date, tags, cover,
  featured state, drafts, and formatted body content
- **Galleries** with shared metadata, introduction, cover, and a draggable sequence
  of photographs
- **Media** with one upload plus reusable alt text, caption, capture date, broad
  location, camera, lens, exposure, and dimensions
- **Site settings** for About text and other small pieces of site copy

Technical photograph metadata lives on the Media item. A gallery row only selects the
image, its display treatment, and optional per-gallery caption/alt overrides.

## Required environment

```dotenv
# Pooled production connection for the restricted milk_yeller_user role.
DATABASE_URL=postgresql://NEON_POOLED_USER_CONNECTION

# Direct connection for migrations only; do not add this to Vercel runtime.
DATABASE_MIGRATION_URL=postgresql://NEON_DIRECT_NEONDB_OWNER_CONNECTION

PAYLOAD_SECRET=LONG_RANDOM_SECRET
NEXT_PUBLIC_SERVER_URL=https://milk-yeller.com

R2_BUCKET=milk-yeller
R2_ACCESS_KEY_ID=BUCKET_SCOPED_ACCESS_KEY
R2_SECRET_ACCESS_KEY=BUCKET_SCOPED_SECRET
R2_ENDPOINT=https://101bc7ae0aa6fb8f7ae931bd96825652.r2.cloudflarestorage.com
R2_PUBLIC_URL=https://media.milk-yeller.com

PREVIEW_SECRET=ANOTHER_LONG_RANDOM_SECRET
```

All values except `NEXT_PUBLIC_SERVER_URL` are server-only. Store them as sensitive
Vercel environment variables and never commit them.

The direct `neondb_owner` production connection belongs in the
`DATABASE_MIGRATION_URL` GitHub Actions secret. Map it to `DATABASE_URL` only for the
Payload migration command; do not add it to the Vercel runtime. Local migrations use
the equivalent direct connection from the Neon `develop` branch.

## Neon database roles

Use the roles as follows:

| Role                  | Purpose                                         | Connection                             |
| --------------------- | ----------------------------------------------- | -------------------------------------- |
| `neondb_owner`        | Owns the database and runs committed migrations | Direct Neon URL in migration jobs      |
| `milk_yeller_user`    | Runs the website and authenticated Payload APIs | Pooled Neon URL in Vercel              |
| `milk_yeller_admin`   | Optional manual database maintenance            | Not used by the application            |
| Payload administrator | Human login for `/admin`                        | Stored in Payload, not a Postgres role |

The Payload administrator is an application user with an email and password; it is
not a Neon role. The Next.js/Payload process uses `milk_yeller_user` for both public
requests and authenticated `/admin` operations, while Payload enforces its own access
control.

Use the database owned by `neondb_owner`. Roles created through Neon's Console, CLI,
or API can inherit `neon_superuser`, so inspect the two custom roles before using
either one:

```sql
SELECT
  rolname,
  rolcreatedb,
  rolcreaterole,
  rolreplication,
  rolbypassrls,
  pg_has_role(rolname, 'neon_superuser', 'MEMBER') AS neon_superuser_member
FROM pg_roles
WHERE rolname IN ('milk_yeller_admin', 'milk_yeller_user');
```

If `neon_superuser_member` is true, revoke that membership and unnecessary role
attributes, then rerun the inspection:

```sql
REVOKE neon_superuser FROM milk_yeller_admin, milk_yeller_user;

ALTER ROLE milk_yeller_admin
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;

ALTER ROLE milk_yeller_user
  NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS NOINHERIT;
```

Connect to the empty database as `neondb_owner` and set default runtime grants
before the first Payload migration:

```sql
-- Replace DATABASE_NAME with the database selected in Neon's Connect dialog.
REVOKE ALL ON DATABASE "DATABASE_NAME" FROM PUBLIC;
GRANT CONNECT ON DATABASE "DATABASE_NAME" TO milk_yeller_user;

REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO milk_yeller_user;

ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO milk_yeller_user;

ALTER DEFAULT PRIVILEGES FOR ROLE neondb_owner IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO milk_yeller_user;
```

After the first migration, grant access to the objects it created:

```sql
GRANT SELECT, INSERT, UPDATE, DELETE
  ON ALL TABLES IN SCHEMA public
  TO milk_yeller_user;

GRANT USAGE, SELECT
  ON ALL SEQUENCES IN SCHEMA public
  TO milk_yeller_user;
```

Do not grant the runtime role database or schema ownership, `CREATE`, `TRUNCATE`, or
migration privileges.

## Safety requirements

- Use a dedicated Neon project, database, or branch for Payload.
- Run production migrations with the direct `neondb_owner` URL; use the pooled
  `milk_yeller_user` URL at runtime.
- Create the first administrator before exposing `/admin`.
- Scope the R2 token to Object Read & Write on `milk-yeller` only.
- Allow R2 upload CORS only from localhost and the exact production origin.
- Accept raster web formats; do not permit SVG uploads.
- Keep RAW files, private originals, and GPS-bearing assets out of the public bucket.
- Upload directly from the browser with short-lived signed requests because Vercel
  Functions have a 4.5 MB request-body limit.
- Public queries must explicitly return published documents; drafts remain private.
- Commit and run Postgres migrations deliberately instead of mutating production
  schema during every preview build.

## Migration sequence

1. Audit the two Neon roles, create the dedicated database and a development branch,
   and establish the restricted runtime grants.
2. Provision the R2 bucket credentials.
3. Add Payload and its Postgres/R2 adapters.
4. Create the admin, media, article, gallery, and settings schemas.
5. Commit the generated database migrations.
6. Migrate existing MDX and local demo media with a repeatable seed script.
7. Verify counts, slugs, metadata, image URLs, drafts, RSS, and sitemap.
8. Switch public reads from the filesystem to Payload.
9. Keep the old MDX for one release as a rollback snapshot.
