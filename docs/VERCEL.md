# Vercel deployment

The application is a native Next.js project. It does not need a `vercel.json` file or
a custom output directory.

## First deployment

1. Push the repository to `SydFloyd/milk-yeller`.
2. In Vercel, choose **New Project** and import that repository.
3. Keep the detected **Next.js** framework preset, repository root, install command,
   build command, and output directory defaults.
4. Add `NEXT_PUBLIC_MEDIA_BASE_URL=https://media.milk-yeller.com` after the R2 custom
   domain is active.
5. Deploy the generated `vercel.app` preview and review every route.
6. Add `milk-yeller.com` to the Vercel project only after the preview is approved.
7. Copy Vercel's current DNS records into Cloudflare, replacing only conflicting web
   records. Preserve mail and unrelated verification records.

Vercel deploys `main` to production. Other branches receive preview deployments.

## Checks

Run this before pushing:

```bash
npm run check
```

The project pins Node.js 24 through `package.json`.
