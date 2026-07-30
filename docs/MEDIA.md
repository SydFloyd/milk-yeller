# Cloudflare R2 media

Use two storage layers:

1. Keep RAW files and archival originals in a private backup that is not the website.
2. Put export-ready web masters in the `milk-yeller` R2 bucket, publicly delivered
   through `https://media.milk-yeller.com`.

Payload uploads new Media objects under the `media/` prefix. The imported starter
assets also retain `generated/` paths for legacy fallback. Object paths should be
treated as durable public URLs.

## Endpoints and credentials

These values have different jobs:

- `R2_ENDPOINT` is the account-level S3 API endpoint:
  `https://101bc7ae0aa6fb8f7ae931bd96825652.r2.cloudflarestorage.com`
- `R2_BUCKET` is `milk-yeller`.
- `R2_PUBLIC_URL` is the public custom domain:
  `https://media.milk-yeller.com`
- `R2_ACCESS_KEY_ID` and `R2_SECRET_ACCESS_KEY` come from an R2 API token with
  **Object Read & Write** access scoped only to this bucket.

The S3 endpoint is not a credential and should not include `/milk-yeller`; the SDK
supplies the bucket separately. Keep the key and secret only in `.env.local` and
Vercel's encrypted environment variables.

## Browser-upload CORS

Payload creates a short-lived signed request on the server, then the browser uploads
the image directly to R2. This avoids Vercel's request-body limit without exposing
the R2 secret. R2 must allow that cross-origin `PUT`.

The policy is installed on the `milk-yeller` bucket. If it must be recreated, use:

```json
[
  {
    "AllowedOrigins": ["http://localhost:3000", "https://milk-yeller.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type", "Content-Length"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Origins must be exact scheme-and-host values with no path or trailing slash. If
uploads need to be tested from a Vercel preview, temporarily add that preview's exact
`https://...vercel.app` origin. Do not use `*` merely to accommodate changing preview
URLs.

After changing CORS, retry in a fresh browser request. If a custom-domain response is
still serving old CORS headers, purge that cached URL in Cloudflare. A 401/403 before
the browser's CORS message usually indicates a signing or token problem instead.

Cloudflare references:

- [R2 CORS](https://developers.cloudflare.com/r2/buckets/cors/)
- [R2 upload objects](https://developers.cloudflare.com/r2/objects/upload-objects/)
- [R2 CORS troubleshooting](https://developers.cloudflare.com/r2/platform/troubleshooting/)

## Export and metadata policy

- Export sRGB web masters around 2200–3000 px on the long edge.
- Prefer high-quality JPEG or WebP; AVIF and PNG are also accepted by the CMS.
- Strip GPS and unintended EXIF before upload.
- Enter visitor-facing metadata explicitly in Payload rather than relying on EXIF at
  runtime.
- Never upload RAW files, private originals, or SVG files to the public bucket.
- Use stable filenames. When replacing pixels, prefer a new filename so browser and
  CDN caches cannot show the previous image.

`npm run media:optimize` remains available for the local generated demo assets. It is
not the normal production upload path.
