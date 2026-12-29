# Milk Yeller

A photography portfolio and journal built with React, vinext and Cloudflare Workers.
The public site and [editor](docs/AUTHORING.md) share the existing Neon Postgres
database. Images live in Cloudflare R2.

## Development

Use Node 24 and run `npm run dev` to open the site on port 3000. Sign in at `/admin`
with an existing editor account. Use a development database for local editing.
The Worker needs `DATABASE_URL` and `SESSION_SECRET` (or the existing `PAYLOAD_SECRET`).
Public URLs and the `MEDIA_BUCKET` binding are defined in `wrangler.jsonc`.

- `npm run lint`, `npm run typecheck` and `npm run test` check the source.
- `npm run build:vinext` creates `dist/client` and `dist/server`.
- `npm run build:production` builds with the production Worker configuration.
- `npm run deploy:production` builds and publishes the Worker using the generated Wrangler configuration.

Production uses the restricted `milk_yeller_runtime` role. No schema changes or
reimport are needed. See [operations](docs/ADMIN-CMS.md) and [media](docs/MEDIA.md).
