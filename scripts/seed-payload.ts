import {
  convertMarkdownToLexical,
  editorConfigFactory,
} from "@payloadcms/richtext-lexical";
import path from "node:path";
import { getPayload } from "payload";
import config from "@payload-config";
import type { Media } from "@/payload-types";
import {
  getArticles as getLegacyArticles,
  getGalleries as getLegacyGalleries,
  type Photo as LegacyPhoto,
} from "@/lib/legacy-content";

type MediaSeed = {
  src: string;
  alt: string;
  caption?: string;
  capturedAt?: string;
  location?: string;
  camera?: string;
  lens?: string;
  focalLength?: string;
  aperture?: string;
  shutterSpeed?: string;
  iso?: string | number;
};

const seedTarget = process.env.PAYLOAD_SEED_TARGET;
const overwriteExisting = process.argv.includes("--overwrite");
const allowProduction = process.argv.includes("--allow-production");

if (seedTarget !== "development" && seedTarget !== "production") {
  throw new Error(
    'Set PAYLOAD_SEED_TARGET to either "development" or "production" before seeding.',
  );
}

if (seedTarget === "production" && !allowProduction) {
  throw new Error("Production seeding requires the explicit --allow-production flag.");
}

function dateTime(value: string) {
  return `${value.slice(0, 10)}T12:00:00.000Z`;
}

function hasValue(value: unknown) {
  return value !== null && value !== undefined && value !== "";
}

function mergeMediaSeed(current: MediaSeed | undefined, incoming: MediaSeed): MediaSeed {
  if (!current) {
    return incoming;
  }

  return Object.fromEntries(
    Object.entries({
      ...current,
      ...incoming,
    }).map(([key, value]) => [
      key,
      hasValue(value) ? value : current[key as keyof MediaSeed],
    ]),
  ) as MediaSeed;
}

function mediaData(seed: MediaSeed) {
  return {
    alt: seed.alt,
    caption: seed.caption,
    capturedAt: seed.capturedAt ? dateTime(seed.capturedAt) : undefined,
    location: seed.location,
    camera: seed.camera,
    lens: seed.lens,
    focalLength: seed.focalLength,
    aperture: seed.aperture,
    shutterSpeed: seed.shutterSpeed,
    iso: hasValue(seed.iso) ? String(seed.iso) : undefined,
    legacyPath: seed.src,
  };
}

async function run() {
  const payload = await getPayload({ config });

  try {
    const legacyArticles = getLegacyArticles();
    const legacyGalleries = getLegacyGalleries();
    const seeds = new Map<string, MediaSeed>();

    for (const gallery of legacyGalleries) {
      seeds.set(
        gallery.cover.src,
        mergeMediaSeed(seeds.get(gallery.cover.src), {
          src: gallery.cover.src,
          alt: gallery.cover.alt,
        }),
      );

      for (const photo of gallery.photos) {
        seeds.set(
          photo.src,
          mergeMediaSeed(seeds.get(photo.src), {
            src: photo.src,
            alt: photo.alt,
            caption: photo.caption,
            capturedAt: photo.capturedAt,
            location: photo.location,
            camera: photo.camera,
            lens: photo.lens,
            focalLength: photo.focalLength,
            aperture: photo.aperture,
            shutterSpeed: photo.shutterSpeed,
            iso: photo.iso,
          }),
        );
      }
    }

    for (const article of legacyArticles) {
      if (!article.cover) {
        continue;
      }

      seeds.set(
        article.cover.src,
        mergeMediaSeed(seeds.get(article.cover.src), {
          src: article.cover.src,
          alt: article.cover.alt,
        }),
      );
    }

    const mediaByLegacyPath = new Map<string, Media>();

    for (const seed of [...seeds.values()].sort((a, b) => a.src.localeCompare(b.src))) {
      const existing = await payload.find({
        collection: "media",
        limit: 1,
        overrideAccess: true,
        where: {
          legacyPath: {
            equals: seed.src,
          },
        },
      });

      const media = existing.docs[0]
        ? overwriteExisting
          ? await payload.update({
              collection: "media",
              id: existing.docs[0].id,
              data: mediaData(seed),
              overrideAccess: true,
            })
          : existing.docs[0]
        : await payload.create({
            collection: "media",
            data: mediaData(seed),
            filePath: path.resolve("public", "media", seed.src),
            overrideAccess: true,
          });

      mediaByLegacyPath.set(seed.src, media);
    }

    const editorConfig = await editorConfigFactory.default({
      config: payload.config,
    });

    for (const article of legacyArticles) {
      const existing = await payload.find({
        collection: "articles",
        limit: 1,
        overrideAccess: true,
        where: {
          slug: {
            equals: article.slug,
          },
        },
      });

      const data = {
        title: article.title,
        slug: article.slug,
        description: article.description,
        publishedAt: dateTime(article.published),
        featured: article.featured,
        sample: article.sample,
        tags: article.tags.map((value) => ({ value })),
        cover: article.cover ? mediaByLegacyPath.get(article.cover.src)?.id : undefined,
        body: convertMarkdownToLexical({
          editorConfig,
          markdown: article.body,
        }),
        _status: article.draft ? ("draft" as const) : ("published" as const),
      };

      if (existing.docs[0]) {
        if (!overwriteExisting) {
          continue;
        }

        if (article.draft) {
          await payload.update({
            collection: "articles",
            id: existing.docs[0].id,
            data,
            draft: true,
            overrideAccess: true,
          });
        } else {
          await payload.update({
            collection: "articles",
            id: existing.docs[0].id,
            data,
            draft: false,
            overrideAccess: true,
          });
        }
      } else {
        if (article.draft) {
          await payload.create({
            collection: "articles",
            data,
            draft: true,
            overrideAccess: true,
          });
        } else {
          await payload.create({
            collection: "articles",
            data,
            draft: false,
            overrideAccess: true,
          });
        }
      }
    }

    for (const gallery of legacyGalleries) {
      const coverMedia = mediaByLegacyPath.get(gallery.cover.src);

      if (!coverMedia) {
        throw new Error(`Missing seeded cover media for ${gallery.slug}`);
      }

      const existing = await payload.find({
        collection: "photo-collections",
        limit: 1,
        overrideAccess: true,
        where: {
          slug: {
            equals: gallery.slug,
          },
        },
      });

      const photos = gallery.photos.map((photo: LegacyPhoto) => {
        const media = mediaByLegacyPath.get(photo.src);

        if (!media) {
          throw new Error(`Missing seeded photo media ${photo.src} for ${gallery.slug}`);
        }

        return {
          image: media.id,
          display: photo.display,
        };
      });

      const data = {
        title: gallery.title,
        slug: gallery.slug,
        description: gallery.description,
        publishedAt: dateTime(gallery.published),
        featured: gallery.featured,
        sample: gallery.sample,
        tags: gallery.tags.map((value) => ({ value })),
        dateRange: gallery.dateRange,
        location: gallery.location,
        cover: coverMedia.id,
        introduction: gallery.body
          ? convertMarkdownToLexical({
              editorConfig,
              markdown: gallery.body,
            })
          : undefined,
        photos,
        _status: gallery.draft ? ("draft" as const) : ("published" as const),
      };

      if (existing.docs[0]) {
        if (!overwriteExisting) {
          continue;
        }

        if (gallery.draft) {
          await payload.update({
            collection: "photo-collections",
            id: existing.docs[0].id,
            data,
            draft: true,
            overrideAccess: true,
          });
        } else {
          await payload.update({
            collection: "photo-collections",
            id: existing.docs[0].id,
            data,
            draft: false,
            overrideAccess: true,
          });
        }
      } else {
        if (gallery.draft) {
          await payload.create({
            collection: "photo-collections",
            data,
            draft: true,
            overrideAccess: true,
          });
        } else {
          await payload.create({
            collection: "photo-collections",
            data,
            draft: false,
            overrideAccess: true,
          });
        }
      }
    }

    console.log(
      JSON.stringify(
        {
          articles: legacyArticles.length,
          media: mediaByLegacyPath.size,
          mode: overwriteExisting ? "overwrite" : "create-only",
          photoCollections: legacyGalleries.length,
          target: seedTarget,
        },
        null,
        2,
      ),
    );
  } finally {
    // Payload can leave an idle Postgres handle alive after all writes finish.
    // Give it a chance to close cleanly, then let this one-shot CLI exit.
    await Promise.race([
      payload.destroy(),
      new Promise<void>((resolve) => {
        setTimeout(resolve, 5_000);
      }),
    ]);
  }
}

await run();
process.exit(0);
