# Cloudflare R2 media

Upload JPEG, PNG, WebP or AVIF files of up to 25 MiB in **Media library**.
Export a web-ready sRGB image and remove GPS coordinates and any other private
metadata before uploading. The browser measures the dimensions and the Worker
stores the original bytes unchanged. Uploaded files are public even while an
entry is in draft.

Add descriptive alt text. Optional fields include a caption, capture date,
location, camera, lens, focal length, aperture, shutter speed and ISO. Changing a
library record affects every entry using it unless the photo has an override.

The Worker writes through `MEDIA_BUCKET` to unique keys under `media/`. The
browser submits to the same origin and needs no storage credentials. The public
URL uses `R2_PUBLIC_URL`. Files are cached for a year, so upload a new file when
replacing pixels. Remove all article covers, collection covers and sequence
references before deleting an image.
