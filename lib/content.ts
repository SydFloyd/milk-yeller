import "server-only";
import type { SerializedEditorState } from "@payloadcms/richtext-lexical/lexical";
import { convertLexicalToPlaintext } from "@payloadcms/richtext-lexical/plaintext";
import { cache } from "react";
import { getPayload } from "payload";
import config from "@payload-config";
import { publishedContentWhere } from "@/cms/access";
import type {
  Article as PayloadArticle,
  Media,
  PhotoCollection as PayloadPhotoCollection,
} from "@/payload-types";
import { mediaUrl } from "@/lib/media";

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

export type Article = {
  slug: string;
  title: string;
  description: string;
  published: string;
  updated?: string;
  tags: string[];
  featured: boolean;
  sample: boolean;
  cover?: ImageData;
  body: PayloadArticle["body"];
  bodyText: string;
};

export type Gallery = {
  slug: string;
  title: string;
  description: string;
  published: string;
  updated?: string;
  tags: string[];
  featured: boolean;
  sample: boolean;
  location?: string;
  dateRange?: string;
  cover: ImageData;
  introduction?: PayloadPhotoCollection["introduction"];
  photos: Photo[];
};

function dateOnly(value?: string | null) {
  return value ? value.slice(0, 10) : undefined;
}

function populatedMedia(value: number | Media | null | undefined): Media | undefined {
  return typeof value === "object" && value !== null ? value : undefined;
}

function imageFromMedia(media: Media, altOverride?: string | null): ImageData {
  const fallbackSource = media.legacyPath ? mediaUrl(media.legacyPath) : "";

  return {
    src: media.url ?? fallbackSource,
    alt: altOverride?.trim() || media.alt,
    width: media.width ?? 1600,
    height: media.height ?? 1200,
    focalPoint:
      typeof media.focalX === "number" && typeof media.focalY === "number"
        ? `${media.focalX}% ${media.focalY}%`
        : undefined,
  };
}

function tagsFromRows(rows: { value: string; id?: string | null }[] | null | undefined) {
  return rows?.map(({ value }) => value).filter(Boolean) ?? [];
}

function normalizeArticle(document: PayloadArticle): Article {
  const cover = populatedMedia(document.cover);

  return {
    slug: document.slug,
    title: document.title,
    description: document.description,
    published: dateOnly(document.publishedAt) ?? document.publishedAt,
    updated: dateOnly(document.updatedAt),
    tags: tagsFromRows(document.tags),
    featured: Boolean(document.featured),
    sample: Boolean(document.sample),
    cover: cover ? imageFromMedia(cover) : undefined,
    body: document.body,
    bodyText: convertLexicalToPlaintext({
      data: document.body as SerializedEditorState,
    }),
  };
}

function normalizeGallery(document: PayloadPhotoCollection): Gallery | undefined {
  const cover = populatedMedia(document.cover);

  if (!cover) {
    return undefined;
  }

  const photos = document.photos.flatMap((row): Photo[] => {
    const media = populatedMedia(row.image);

    if (!media) {
      return [];
    }

    return [
      {
        id: String(media.id),
        ...imageFromMedia(media, row.altOverride),
        caption: row.captionOverride?.trim() || media.caption || undefined,
        capturedAt: dateOnly(media.capturedAt),
        location: media.location ?? undefined,
        camera: media.camera ?? undefined,
        lens: media.lens ?? undefined,
        focalLength: media.focalLength ?? undefined,
        aperture: media.aperture ?? undefined,
        shutterSpeed: media.shutterSpeed ?? undefined,
        iso: media.iso ?? undefined,
        display: row.display,
      },
    ];
  });

  return {
    slug: document.slug,
    title: document.title,
    description: document.description,
    published: dateOnly(document.publishedAt) ?? document.publishedAt,
    updated: dateOnly(document.updatedAt),
    tags: tagsFromRows(document.tags),
    featured: Boolean(document.featured),
    sample: Boolean(document.sample),
    location: document.location ?? undefined,
    dateRange: document.dateRange ?? undefined,
    cover: imageFromMedia(cover),
    introduction: document.introduction ?? undefined,
    photos,
  };
}

const payloadClient = cache(() => getPayload({ config }));

export const getArticles = cache(async () => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "articles",
    depth: 2,
    overrideAccess: true,
    pagination: false,
    sort: "-publishedAt",
    where: publishedContentWhere(),
  });

  return result.docs.map(normalizeArticle);
});

export const getGalleries = cache(async () => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "photo-collections",
    depth: 2,
    overrideAccess: true,
    pagination: false,
    sort: "-publishedAt",
    where: publishedContentWhere(),
  });

  return result.docs
    .map(normalizeGallery)
    .filter((gallery): gallery is Gallery => Boolean(gallery));
});

export const getArticle = cache(async (slug: string) => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "articles",
    depth: 2,
    limit: 1,
    overrideAccess: true,
    where: {
      and: [
        {
          slug: {
            equals: slug,
          },
        },
        publishedContentWhere(),
      ],
    },
  });

  return result.docs[0] ? normalizeArticle(result.docs[0]) : undefined;
});

export const getGallery = cache(async (slug: string) => {
  const payload = await payloadClient();
  const result = await payload.find({
    collection: "photo-collections",
    depth: 2,
    limit: 1,
    overrideAccess: true,
    where: {
      and: [
        {
          slug: {
            equals: slug,
          },
        },
        publishedContentWhere(),
      ],
    },
  });

  return result.docs[0] ? normalizeGallery(result.docs[0]) : undefined;
});
