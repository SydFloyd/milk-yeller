# Media direction: Cloudflare R2

Use two layers:

1. Keep RAW files and archival originals in a private backup that is not the website.
2. Put export-ready web masters in an R2 bucket, exposed at
   `media.milk-yeller.com`.

This keeps large binaries out of Git, preserves portable object paths, and makes media
independent of the site framework.

## Suggested setup

Create a bucket for web masters:

```bash
npx wrangler r2 bucket create milk-yeller-web
```

In Cloudflare, attach `media.milk-yeller.com` as the bucket's custom domain. Do not use
an `r2.dev` URL for production.

Use readable, durable keys:

```text
collections/weather-held/tidal-morning.webp
essays/on-looking-slowly/afternoon-room.webp
```

Upload an export:

```bash
npx wrangler r2 object put \
  milk-yeller-web/collections/weather-held/tidal-morning.webp \
  --file ./exports/tidal-morning.webp \
  --remote
```

Set these values for builds after the custom domains are active:

```dotenv
NEXT_PUBLIC_MEDIA_BASE_URL=https://media.milk-yeller.com
```

This moves all relative content URLs to R2. Vercel's native Next.js image optimizer
generates the responsive AVIF/WebP variants used by the public site.

## Export policy

- Export web masters in sRGB at roughly 2200–3000 px on the long edge.
- Prefer high-quality JPEG or WebP; do not upload RAW files to the public bucket.
- Strip GPS and other unintended EXIF before upload.
- Record visitor-facing metadata explicitly in Markdown instead of reading EXIF at
  runtime.
- Give objects long immutable cache headers; change the filename when pixels change.

The planned Payload admin uses direct, signed browser uploads to this same bucket.
That avoids routing full-resolution uploads through a Vercel Function and keeps R2
credentials on the server.

The local `npm run media:optimize` command converts source PNG/JPEG/TIFF files in
`public/media/generated/` to metadata-free WebP demo assets. For personal work, export
from the normal photo workflow and upload the finished web master to R2.
