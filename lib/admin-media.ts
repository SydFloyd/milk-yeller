import { z } from "zod";
import { AdminError } from "./admin-api";
import { query, withTransaction } from "./db";
import { type MediaRow, mediaSource } from "./media";
import { requestContext, setting } from "./request-context";

const limit = 25 * 1024 * 1024;
const optional = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);
const metadata = z.object({
  alt: z.string().trim().min(1),
  caption: optional,
  captured_at: z
    .union([z.iso.date(), z.iso.datetime({ offset: true }), z.literal("")])
    .nullish()
    .transform((value) => value || null),
  location: optional,
  camera: optional,
  lens: optional,
  focal_length: optional,
  aperture: optional,
  shutter_speed: optional,
  iso: optional,
});
const dimensions = z.object({
  width: z.coerce.number().int().positive(),
  height: z.coerce.number().int().positive(),
});

function bucket() {
  const binding = requestContext.getStore()?.mediaBucket;
  if (!binding) throw new AdminError("Media storage is unavailable.", 503);
  return binding;
}

export async function listMedia(id?: number) {
  const rows = await query<{ item: MediaRow }>(
    `SELECT to_jsonb(m) AS item FROM media m
      WHERE ($1::integer IS NULL OR id = $1) ORDER BY created_at DESC, id DESC`,
    [id ?? null],
  );
  return rows.map(({ item }) => ({ ...item, url: mediaSource(item) }));
}

function imageExtension(bytes: Uint8Array, type: string) {
  const matches = (start: number, value: string) =>
    value.split("").every((ch, index) => ch.charCodeAt(0) === bytes[start + index]);
  if (type === "image/jpeg" && matches(0, "\xff\xd8\xff")) return "jpg";
  if (type === "image/png" && matches(0, "\x89PNG\r\n\x1a\n")) return "png";
  if (type === "image/webp" && matches(0, "RIFF") && matches(8, "WEBP")) return "webp";
  if (type === "image/avif" && matches(4, "ftyp")) {
    const size = Math.min(bytes.length, new DataView(bytes.buffer).getUint32(0), 256);
    for (let i = 8; i + 4 <= size; i += 4) {
      if (matches(i, "avif") || matches(i, "avis")) return "avif";
    }
  }
  throw new AdminError("Choose a JPEG, PNG, WebP or AVIF image.", 415);
}

export async function uploadMedia(request: Request) {
  if (Number(request.headers.get("content-length")) > limit + 1024 * 1024) {
    throw new AdminError("Images must be at most 25 MiB.", 413);
  }
  const data = await request.formData();
  const file = data.get("file");
  if (!(file instanceof File) || !file.size) throw new AdminError("Choose an image.");
  if (file.size > limit) throw new AdminError("Images must be at most 25 MiB.", 413);
  const fields = Object.fromEntries(data);
  const parsed = metadata.safeParse(fields);
  const size = dimensions.safeParse(fields);
  if (!parsed.success || !size.success)
    throw new AdminError("Check the alt text, date and image dimensions.");

  const base = setting("R2_PUBLIC_URL")?.replace(/\/+$/, "");
  if (!base) throw new AdminError("Media URLs are unavailable.", 503);
  const buffer = await file.arrayBuffer();
  const extension = imageExtension(new Uint8Array(buffer), file.type);
  const stem =
    file.name
      .replace(/\.[^.]*$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .slice(0, 80)
      .replace(/^-+|-+$/g, "") || "image";
  const filename = `${stem}-${crypto.randomUUID()}.${extension}`;
  const key = `media/${filename}`;
  const storage = bucket();
  await storage.put(key, buffer, {
    httpMetadata: {
      contentType: file.type,
      cacheControl: "public, max-age=31536000, immutable",
    },
  });
  const record = {
    ...parsed.data,
    ...size.data,
    filesize: file.size,
    mime_type: file.type,
    filename,
    prefix: "media",
    url: `${base}/media/${encodeURIComponent(filename)}`,
  };
  try {
    const columns = Object.keys(record);
    const [saved] = await query<{ id: number; url: string }>(
      `INSERT INTO media (${columns.join(", ")}) VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")})
       RETURNING id, url`,
      Object.values(record),
    );
    return saved;
  } catch (error) {
    await storage.delete(key);
    throw error;
  }
}

export async function editMedia(id: number, input: object) {
  const parsed = metadata.partial().safeParse(input);
  if (!parsed.success || !Object.keys(parsed.data).length)
    throw new AdminError("Check the image metadata.");
  const columns = Object.keys(parsed.data).map((name, i) => `${name} = $${i + 2}`);
  const [saved] = await query<{ id: number }>(
    `UPDATE media SET ${columns.join(", ")}, updated_at = NOW() WHERE id = $1 RETURNING id`,
    [id, ...Object.values(parsed.data)],
  );
  if (!saved) throw new AdminError("Image not found.", 404);
  return saved;
}

export function deleteMedia(id: number) {
  return withTransaction(async (client) => {
    // FOR UPDATE serializes the check with concurrent foreign-key references.
    const {
      rows: [image],
    } = await client.query<Pick<MediaRow, "prefix" | "filename">>(
      "SELECT prefix, filename FROM media WHERE id = $1 FOR UPDATE",
      [id],
    );
    if (!image) throw new AdminError("Image not found.", 404);
    const {
      rows: [references],
    } = await client.query<{ used: boolean }>(
      `SELECT EXISTS(SELECT 1 FROM articles WHERE cover_id = $1)
       OR EXISTS(SELECT 1 FROM photo_collections WHERE cover_id = $1)
       OR EXISTS(SELECT 1 FROM photo_collections_photos WHERE image_id = $1) AS used`,
      [id],
    );
    if (references.used)
      throw new AdminError(
        "Remove this image from every article and photo collection before deleting it.",
        409,
      );
    await client.query("DELETE FROM media WHERE id = $1", [id]);
    if (image.filename) {
      const key = image.prefix ? `${image.prefix}/${image.filename}` : image.filename;
      await bucket().delete(key);
    }
  });
}
