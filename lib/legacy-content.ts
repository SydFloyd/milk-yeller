import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { cache } from "react";
import { z } from "zod";

const contentRoot = path.join(process.cwd(), "content");
const isoDate = z.preprocess(
  (value) => (value instanceof Date ? value.toISOString().slice(0, 10) : value),
  z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use a date in YYYY-MM-DD format"),
);

const imageSchema = z.object({
  src: z.string().min(1),
  alt: z.string().min(1, "Every image needs useful alt text"),
  width: z.coerce.number().int().positive(),
  height: z.coerce.number().int().positive(),
  focalPoint: z.string().optional(),
});

export const photoSchema = imageSchema.extend({
  id: z.string().min(1),
  caption: z.string().optional(),
  capturedAt: isoDate.optional(),
  location: z.string().optional(),
  camera: z.string().optional(),
  lens: z.string().optional(),
  focalLength: z.string().optional(),
  aperture: z.string().optional(),
  shutterSpeed: z.string().optional(),
  iso: z.union([z.string(), z.coerce.number()]).optional(),
  display: z.enum(["wide", "standard", "portrait"]).default("standard"),
});

const sharedEntrySchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  published: isoDate,
  updated: isoDate.optional(),
  tags: z.array(z.string()).default([]),
  featured: z.boolean().default(false),
  draft: z.boolean().default(false),
  sample: z.boolean().default(false),
});

const articleSchema = sharedEntrySchema.extend({
  cover: imageSchema.optional(),
});

const gallerySchema = sharedEntrySchema.extend({
  location: z.string().optional(),
  dateRange: z.string().optional(),
  cover: imageSchema,
  photos: z.array(photoSchema).min(1),
});

export type Photo = z.infer<typeof photoSchema>;
export type ArticleData = z.infer<typeof articleSchema>;
export type GalleryData = z.infer<typeof gallerySchema>;

export type Article = ArticleData & {
  slug: string;
  body: string;
};

export type Gallery = GalleryData & {
  slug: string;
  body: string;
};

function listContentFiles(collection: "writing" | "photography") {
  const directory = path.join(contentRoot, collection);

  return fs
    .readdirSync(directory)
    .filter((file) => /\.mdx?$/.test(file))
    .sort();
}

function readContentFile<T>(
  collection: "writing" | "photography",
  file: string,
  schema: z.ZodType<T>,
) {
  const fullPath = path.join(contentRoot, collection, file);
  const source = fs.readFileSync(fullPath, "utf8");
  const parsed = matter(source);
  const result = schema.safeParse(parsed.data);

  if (!result.success) {
    const details = z.prettifyError(result.error);
    throw new Error(`Invalid frontmatter in ${collection}/${file}\n${details}`);
  }

  return {
    ...result.data,
    slug: file.replace(/\.mdx?$/, ""),
    body: parsed.content.trim(),
  };
}

function isPublishable(entry: { draft: boolean }) {
  return process.env.NODE_ENV !== "production" || !entry.draft;
}

export const getArticles = cache(() =>
  listContentFiles("writing")
    .map((file) => readContentFile("writing", file, articleSchema) as Article)
    .filter(isPublishable)
    .sort((a, b) => b.published.localeCompare(a.published)),
);

export const getGalleries = cache(() =>
  listContentFiles("photography")
    .map((file) => readContentFile("photography", file, gallerySchema) as Gallery)
    .filter(isPublishable)
    .sort((a, b) => b.published.localeCompare(a.published)),
);

export function getArticle(slug: string) {
  return getArticles().find((article) => article.slug === slug);
}

export function getGallery(slug: string) {
  return getGalleries().find((gallery) => gallery.slug === slug);
}
