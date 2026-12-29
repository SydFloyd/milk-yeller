import "server-only";
import { cache } from "react";
import { query } from "./db";
import { mediaSource, type MediaRow } from "./media";
import { richTextToPlaintext, type RichText } from "./rich-text";

export type ImageData = {
  src: string;
  alt: string;
  width: number;
  height: number;
  focalPoint?: string;
};

export type Photo = ImageData & {
  id: string;
  caption?: string;
  capturedAt?: string;
  location?: string;
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string;
  display: "wide" | "standard" | "portrait";
};

type Entry = {
  slug: string;
  title: string;
  description: string;
  published: string;
  updated?: string;
  tags: string[];
  featured: boolean;
  sample: boolean;
};

export type Article = Entry & {
  cover?: ImageData;
  body: RichText;
  bodyText: string;
};

export type Gallery = Entry & {
  location?: string;
  dateRange?: string;
  cover: ImageData;
  introduction?: RichText;
  photos: Photo[];
};

type EntryRow = Omit<Entry, "published" | "updated"> & {
  published_at: Date;
  updated_at: Date;
  cover: MediaRow | null;
};
type GalleryRow = EntryRow & {
  cover: MediaRow;
  location: string | null;
  date_range: string | null;
  introduction: RichText | null;
  photos: {
    id: string;
    image: MediaRow;
    display: Photo["display"];
    caption_override: string | null;
    alt_override: string | null;
  }[];
};

function imageFromMedia(media: MediaRow, altOverride?: string | null): ImageData {
  return {
    src: mediaSource(media),
    alt: altOverride?.trim() || media.alt,
    width: Number(media.width) || 1600,
    height: Number(media.height) || 1200,
    focalPoint:
      media.focal_x != null && media.focal_y != null
        ? `${media.focal_x}% ${media.focal_y}%`
        : undefined,
  };
}

function entry(row: EntryRow): Entry {
  return {
    slug: row.slug,
    title: row.title,
    description: row.description ?? "",
    published: row.published_at.toISOString().slice(0, 10),
    updated: row.updated_at.toISOString().slice(0, 10),
    tags: row.tags.filter(Boolean),
    featured: Boolean(row.featured),
    sample: Boolean(row.sample),
  };
}

const publication = `WHERE e._status = 'published' AND e.published_at <= NOW()
  AND ($1::varchar IS NULL OR e.slug = $1)
  ORDER BY e.published_at DESC, e.id DESC`;

async function articles(slug: string | null): Promise<Article[]> {
  const rows = await query<EntryRow & { body: RichText }>(
    `SELECT e.*, to_jsonb(m) AS cover,
      ARRAY(SELECT value FROM articles_tags WHERE _parent_id = e.id ORDER BY _order) AS tags
     FROM articles e LEFT JOIN media m ON m.id = e.cover_id
     ${publication}`,
    [slug],
  );
  return rows.map((row) => ({
    ...entry(row),
    cover: row.cover ? imageFromMedia(row.cover) : undefined,
    body: row.body,
    bodyText: richTextToPlaintext(row.body),
  }));
}

async function galleries(slug: string | null): Promise<Gallery[]> {
  const rows = await query<GalleryRow>(
    `SELECT e.*, to_jsonb(m) AS cover,
      ARRAY(SELECT value FROM photo_collections_tags WHERE _parent_id = e.id ORDER BY _order) AS tags,
      COALESCE((SELECT jsonb_agg(to_jsonb(p) || jsonb_build_object('image', to_jsonb(i)) ORDER BY p._order)
        FROM photo_collections_photos p JOIN media i ON i.id = p.image_id
        WHERE p._parent_id = e.id), '[]'::jsonb) AS photos
     FROM photo_collections e JOIN media m ON m.id = e.cover_id
     ${publication}`,
    [slug],
  );
  return rows.map((row) => ({
    ...entry(row),
    cover: imageFromMedia(row.cover),
    location: row.location ?? undefined,
    dateRange: row.date_range ?? undefined,
    introduction: row.introduction ?? undefined,
    photos: row.photos.map(({ id, image, display, caption_override, alt_override }) => ({
      id,
      ...imageFromMedia(image, alt_override),
      caption: caption_override?.trim() || image.caption || undefined,
      capturedAt: image.captured_at
        ? new Date(image.captured_at).toISOString().slice(0, 10)
        : undefined,
      location: image.location ?? undefined,
      camera: image.camera ?? undefined,
      lens: image.lens ?? undefined,
      focalLength: image.focal_length ?? undefined,
      aperture: image.aperture ?? undefined,
      shutterSpeed: image.shutter_speed ?? undefined,
      iso: image.iso ?? undefined,
      display: display ?? "standard",
    })),
  }));
}

export const getArticles = cache(() => articles(null));
export const getGalleries = cache(() => galleries(null));
export const getArticle = cache(async (slug: string) => (await articles(slug)).at(0));
export const getGallery = cache(async (slug: string) => (await galleries(slug)).at(0));
