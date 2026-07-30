# Authoring in `/admin`

Payload CMS is the normal editing interface. The public website has no comments,
forms, accounts, or other visitor input.

## Sign in

Open one of these URLs and sign in with a **Payload user** email and password:

- local: `http://localhost:3000/admin`
- production: `https://milk-yeller.com/admin`

The first time a database has no Payload users, `/admin` offers a create-first-user
screen. Use it only on a protected local or preview deployment; production is
bootstrapped before its CMS routes become public. The Neon `develop` and production
branches contain separate data, so each needs its own first user.

A Payload user is not a Neon/Postgres role. Signing in never exposes or switches
database credentials; the server continues to use its restricted
`milk_yeller_runtime` connection. See [ADMIN-CMS.md](ADMIN-CMS.md).

## Articles

Choose **Content → Articles**, then create or open an article.

- **Title** is the displayed heading.
- **Slug** becomes `/writing/<slug>`. Leave it blank initially to derive it from the
  title. Avoid changing a published slug unless the old URL will be redirected.
- **Description** appears on index pages and in social/search metadata.
- **Published at** controls the displayed date and ordering.
- **Featured** makes the article eligible for homepage placement.
- **Sample** labels starter material and should be off for personal work.
- **Tags** are short descriptive topics.
- **Cover** selects an optional Media item.
- **Body** is the formatted article.

The body editor supports headings, links, lists, quotes, bold, italic, and other basic
formatting. Familiar Markdown shortcuts work while typing—for example `## ` for a
heading, `- ` for a list, and `> ` for a quote—but Payload stores structured rich
text rather than a Markdown file.

Use **Save Draft** while working and **Publish** only when the article is ready.
Autosave and version history do not make a draft public.

## Media

Choose **Photography → Media** to upload or edit an image. New uploads go directly
from the browser to Cloudflare R2; the R2 secret remains server-side.

Every image requires useful **alt text** describing what is visible. A caption adds
context but does not replace alt text. Optional fields include:

- capture date and a broad visitor-facing location
- camera and lens
- focal length, aperture, shutter speed, and ISO
- crop and focal point

Accepted uploads are JPEG, PNG, WebP, and AVIF. Keep RAW files, private originals,
SVGs, and GPS-sensitive metadata out of the public bucket. Export web-ready sRGB
masters before uploading.

## Photo collections

Choose **Photography → Photo collections**, then create or open a collection.

Add the title, slug, description, publication date, optional date range/location,
cover, and optional introductory rich text. In **Photos**:

1. add a row and select an existing Media item;
2. choose `Wide`, `Standard`, or `Portrait`;
3. optionally override that image's caption or alt text for this collection; and
4. drag rows into the intended editorial sequence.

The Media item's caption and alt text are used when an override is blank. Reusing one
Media item therefore keeps technical metadata in one place.

As with articles, save a draft until the collection is ready, then publish it.

## What becomes public

Only published Articles and Photo collections are returned to unauthenticated
visitors. Media files attached to those pages are public objects because the website
must display them, but Media records and their metadata APIs require an authenticated
Payload user. User records are never public.

The legacy files in `content/` are retained for the initial import and rollback. Do
not edit them expecting the public site to change, and do not rerun
`npm run payload:seed` as a routine publishing step. It is create-only by default;
the explicit `--overwrite` mode replaces starter records whose slugs already exist.
