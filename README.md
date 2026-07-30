# Milk Yeller

An editorial photography portfolio and journal for
[milk-yeller.com](https://milk-yeller.com). The public site is read-only; its
articles, photo collections, and media are edited in the private Payload CMS at
`/admin`.

## Stack

- Next.js App Router on Vercel
- Payload CMS in the same Next.js application
- Neon Postgres for content and Payload users
- Cloudflare R2 at `media.milk-yeller.com` for public web images
- self-hosted variable EB Garamond

## Local development

Requirements: Node.js 24 and npm.

```bash
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Replace every `REPLACE_*` value in `.env.local`, then open:

- public site: `http://localhost:3000`
- editor: `http://localhost:3000/admin`

Use the pooled, restricted Neon `develop` connection for `DATABASE_URL`. Database
migrations use the direct owner connection only for the migration command; see
[docs/VERCEL.md](docs/VERCEL.md).

Before pushing:

```bash
npm run check
```

## Editing

Sign in at `/admin`. Articles use a rich-text editor with familiar Markdown
shortcuts, while photo collections provide draggable image rows and structured
photograph metadata. Drafts and autosaves are private until explicitly published.

See [docs/AUTHORING.md](docs/AUTHORING.md) for the day-to-day workflow and
[docs/ADMIN-CMS.md](docs/ADMIN-CMS.md) for access, roles, and maintenance.

The files in `content/` and `public/media/generated/` are retained as the import and
rollback source for the starter material. They are no longer the normal editing
interface. The demo photographs are generated assets; their provenance is recorded
in [docs/DEMO_IMAGES.md](docs/DEMO_IMAGES.md).

## Deployment

Vercel previews use the Neon `develop` branch; `main` uses production. Schema changes
are committed as Payload migrations and applied manually to production **before**
merging the code that needs them. Production migrations never run during a Vercel
build.

See [docs/VERCEL.md](docs/VERCEL.md) for the release sequence and
[docs/MEDIA.md](docs/MEDIA.md) for R2 setup and CORS.
