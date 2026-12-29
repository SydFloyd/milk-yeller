import type { PoolClient } from "@neondatabase/serverless";
import { z } from "zod";
import { AdminError } from "./admin-api";
import { query, withTransaction } from "./db";
import { markdownToRichText, richTextToMarkdown } from "./rich-text";

const tables = { articles: "articles", collections: "photo_collections" } as const;
export type Kind = keyof typeof tables;
export type Listing = {
  id: number;
  title: string | null;
  slug: string | null;
  published_at: Date | null;
  _status: "draft" | "published";
  featured: boolean;
  sample: boolean;
};

const mediaId = z.int().positive().max(2147483647);
const optionalText = z
  .string()
  .trim()
  .nullish()
  .transform((value) => value || null);
const photo = z.object({
  image_id: mediaId,
  display: z.enum(["wide", "standard", "portrait"]).default("standard"),
  caption_override: optionalText,
  alt_override: optionalText,
});
export type PhotoItem = z.infer<typeof photo>;

const entry = z.object({
  title: z.string().trim().min(1),
  slug: z.string().trim().nullish(),
  description: optionalText,
  published_at: z.iso.datetime({ offset: true }).or(z.iso.date()).nullish(),
  _status: z.enum(["draft", "published"]).default("draft"),
  featured: z.boolean().default(false),
  sample: z.boolean().default(false),
  tags: z
    .union([z.string().transform((value) => value.split(",")), z.array(z.string())])
    .default([])
    .transform((tags) => tags.map((tag) => tag.trim()).filter(Boolean)),
  cover_id: mediaId.nullish(),
  body: z.string().nullish(),
  introduction: z.string().nullish(),
  date_range: optionalText,
  location: optionalText,
  photos: z.array(photo).default([]),
});

export type EditableEntry = Omit<Listing, "published_at"> & {
  description: string | null;
  published_at: string | null;
  cover_id: number | null;
  tags: string[];
  body?: string;
  introduction?: string;
  date_range?: string | null;
  location?: string | null;
  photos?: PhotoItem[];
};

export function listEntries(kind: Kind) {
  return query<Listing>(
    `SELECT id, title, slug, published_at, _status, featured, sample FROM ${tables[kind]}
     ORDER BY updated_at DESC, id DESC`,
  );
}

export async function getEntry(
  kind: Kind,
  id: number,
  client?: PoolClient,
): Promise<EditableEntry | undefined> {
  const table = tables[kind];
  const photos =
    kind === "collections"
      ? `,
    COALESCE((SELECT jsonb_agg(jsonb_build_object(
      'image_id', image_id, 'display', display, 'caption_override', caption_override, 'alt_override', alt_override)
      ORDER BY _order) FROM photo_collections_photos WHERE _parent_id = e.id), '[]'::jsonb) AS photos`
      : "";
  const sql = `SELECT e.*, ARRAY(SELECT value FROM ${table}_tags
      WHERE _parent_id = e.id AND value IS NOT NULL ORDER BY _order) AS tags ${photos}
    FROM ${table} e WHERE e.id = $1 ${client ? "FOR UPDATE" : ""}`;
  type Row = Omit<EditableEntry, "published_at" | "body" | "introduction"> & {
    published_at: Date | null;
    body?: unknown;
    introduction?: unknown;
  };
  const [row] = client
    ? (await client.query<Row>(sql, [id])).rows
    : await query<Row>(sql, [id]);
  if (!row) return;
  const { body, introduction, ...rest } = row;
  return {
    ...rest,
    published_at: row.published_at?.toISOString() ?? null,
    ...(kind === "articles"
      ? { body: richTextToMarkdown(body) }
      : { introduction: richTextToMarkdown(introduction) }),
  };
}

export function prepareEntry(kind: Kind, input: unknown) {
  const result = entry.safeParse(input);
  if (!result.success)
    throw new AdminError(`Check the ${result.error.issues[0].path.join(" ")} field.`);
  const data = result.data;
  const slug = (data.slug || data.title)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) throw new AdminError("Enter a slug with letters or numbers.");
  if (kind === "collections" && !data.cover_id)
    throw new AdminError("Choose a cover photograph.");
  if (data._status === "published") {
    if (!data.description) throw new AdminError("Add a description before publishing.");
    if (kind === "articles" && !data.body?.trim())
      throw new AdminError("Write the article before publishing.");
    if (kind === "collections" && !data.photos.length)
      throw new AdminError("Add a photograph before publishing.");
  }
  const fields = {
    title: data.title,
    slug,
    description: data.description,
    published_at:
      data.published_at ||
      (data._status === "published" ? new Date().toISOString() : null),
    _status: data._status,
    featured: data.featured,
    sample: data.sample,
    cover_id: data.cover_id ?? null,
    ...(kind === "articles"
      ? { body: markdownToRichText(data.body ?? "") }
      : {
          introduction: data.introduction?.trim()
            ? markdownToRichText(data.introduction)
            : null,
          date_range: data.date_range,
          location: data.location,
        }),
  };
  return { fields, tags: data.tags, photos: data.photos };
}

export function saveEntry(kind: Kind, input: object, id?: number) {
  const table = tables[kind];
  return withTransaction(async (client) => {
    const current = id ? await getEntry(kind, id, client) : undefined;
    if (id && !current) throw new AdminError("Entry not found.", 404);
    const { fields, tags, photos } = prepareEntry(kind, { ...current, ...input });
    // Identifiers come exclusively from the table map and fields selected above.
    const columns = Object.keys(fields);
    const values = Object.values(fields);
    const sql = id
      ? `UPDATE ${table} SET ${columns.map((col, i) => `${col} = $${i + 1}`).join(", ")},
          updated_at = NOW() WHERE id = $${columns.length + 1} RETURNING id`
      : `INSERT INTO ${table} (${columns.join(", ")})
         VALUES (${columns.map((_, i) => `$${i + 1}`).join(", ")}) RETURNING id`;
    const {
      rows: [saved],
    } = await client.query<{ id: number }>(sql, id ? [...values, id] : values);
    await client.query(`DELETE FROM ${table}_tags WHERE _parent_id = $1`, [saved.id]);
    if (tags.length) {
      await client.query(
        `INSERT INTO ${table}_tags (_parent_id, _order, id, value)
        SELECT $1, ord, tag->>'id', tag->>'value'
        FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS t(tag, ord)`,
        [
          saved.id,
          JSON.stringify(tags.map((value) => ({ id: crypto.randomUUID(), value }))),
        ],
      );
    }
    if (kind === "collections") {
      await client.query("DELETE FROM photo_collections_photos WHERE _parent_id = $1", [
        saved.id,
      ]);
      if (photos.length) {
        await client.query(
          `INSERT INTO photo_collections_photos
            (_parent_id, _order, id, image_id, display, caption_override, alt_override)
           SELECT $1, ord, p->>'id', (p->>'image_id')::integer,
             (p->>'display')::enum_photo_collections_photos_display, p->>'caption_override', p->>'alt_override'
           FROM jsonb_array_elements($2::jsonb) WITH ORDINALITY AS t(p, ord)`,
          [
            saved.id,
            JSON.stringify(photos.map((item) => ({ ...item, id: crypto.randomUUID() }))),
          ],
        );
      }
    }
    return saved;
  });
}

export async function deleteEntry(kind: Kind, id: number) {
  const rows = await query(`DELETE FROM ${tables[kind]} WHERE id = $1 RETURNING id`, [
    id,
  ]);
  if (!rows.length) throw new AdminError("Entry not found.", 404);
}
