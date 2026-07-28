# Milk Yeller

An editorial photography portfolio and journal for
[milk-yeller.com](https://milk-yeller.com). The published site is read-only and the
source of truth is Markdown in Git—there is no runtime database or CMS to maintain.

## Local development

Requirements: Node.js 22.12 or newer and npm.

```bash
npm install
npm run dev
```

Then open `http://localhost:3000`.

Before publishing:

```bash
npm run check
npm run build:cloudflare
```

## Editing the site

- Essays: `content/writing/*.mdx`
- Photo collections: `content/photography/*.mdx`
- Site title, description, and navigation: `lib/site.ts`
- About text: `app/about/page.tsx`
- Local photographs: `public/media/`

See [docs/AUTHORING.md](docs/AUTHORING.md) for frontmatter examples and the editing
workflow. Set `draft: true` to keep an entry out of production while retaining it in
local development.

The initial entries are labeled sample material. The demo photographs are generated
assets and should be replaced before treating the site as the author's documentary
portfolio. Their prompt set and provenance are recorded in
[docs/DEMO_IMAGES.md](docs/DEMO_IMAGES.md).

## Architecture

- Next.js App Router with React Server Components
- MDX parsed at build time and validated with Zod
- Self-hosted variable EB Garamond
- OpenNext output for Cloudflare-compatible deployment
- RSS, sitemap, Open Graph metadata, and responsive image handling

Neon is intentionally not used. A database would add credentials, migrations, runtime
queries, and an admin surface without benefiting a single-author read-only site.

For a growing library, published web masters belong in Cloudflare R2 behind
`media.milk-yeller.com`; only Markdown and small design assets belong in Git. See
[docs/MEDIA.md](docs/MEDIA.md).
