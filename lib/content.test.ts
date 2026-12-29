import { describe, expect, it, vi } from "vitest";
import { getArticle, getGallery } from "./content";
import { getArticles, getGalleries } from "./legacy-content";
import { requestContext } from "./request-context";

const { query } = vi.hoisted(() => ({ query: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("./db", () => ({ query }));

describe("content library", () => {
  it("loads articles in reverse chronological order", () => {
    const articles = getArticles();

    expect(articles.length).toBeGreaterThan(0);
    expect(articles.map((article) => article.published)).toEqual(
      [...articles]
        .map((article) => article.published)
        .sort()
        .reverse(),
    );
  });

  it("requires unique photo ids within each collection", () => {
    for (const gallery of getGalleries()) {
      const ids = gallery.photos.map((photo) => photo.id);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it("ships useful alt text for every content image", () => {
    for (const gallery of getGalleries()) {
      expect(gallery.cover.alt.length).toBeGreaterThan(10);
      for (const photo of gallery.photos) {
        expect(photo.alt.length).toBeGreaterThan(10);
      }
    }
  });
});

describe("published Neon content", () => {
  const shared = {
    title: "First light",
    slug: "first-light",
    description: "Morning in the hills",
    published_at: new Date("2026-01-02T03:00:00Z"),
    updated_at: new Date("2026-01-04T12:00:00Z"),
    tags: ["morning", "hills"],
    featured: true,
    sample: false,
  };
  const image = {
    id: 9,
    alt: "View of the hills",
    url: "https://media.example.org/9.jpg",
    width: 123,
    height: 456,
    focal_x: 0,
    focal_y: 75,
    caption: "Early light",
    captured_at: "2025-12-31T12:00:00Z",
    focal_length: "50 mm",
  };
  it("rebuilds a retired Payload file URL from its R2 key", async () => {
    const cover = {
      ...image,
      url: "/api/media/file/early%20light.jpg",
      filename: "early light.jpg",
      prefix: "media",
    };
    query.mockResolvedValueOnce([{ ...shared, cover, body: "A view." }]);
    const row = await requestContext.run(
      { env: { R2_PUBLIC_URL: "https://media.example.org/" } },
      () => getArticle("first-light"),
    );
    expect(row?.cover?.src).toBe("https://media.example.org/media/early%20light.jpg");
  });
  it("limits public reads to published, due rows and maps article text", async () => {
    query.mockResolvedValueOnce([
      { ...shared, cover: null, body: { format: "markdown", markdown: "**Daybreak**" } },
    ]);
    expect(await getArticle("first-light")).toMatchObject({
      published: "2026-01-02",
      updated: "2026-01-04",
      tags: ["morning", "hills"],
      cover: undefined,
      bodyText: "Daybreak",
    });
    expect(query).toHaveBeenCalledWith(
      expect.stringContaining("e._status = 'published' AND e.published_at <= NOW()"),
      ["first-light"],
    );
    query.mockResolvedValueOnce([]);
    expect(await getArticle("missing")).toBeUndefined();
  });
  it("retains collection sequence, overrides, EXIF fields and focal points", async () => {
    query.mockResolvedValueOnce([
      {
        ...shared,
        cover: image,
        photos: [
          {
            id: "first",
            display: "wide",
            alt_override: "First view",
            caption_override: "New light",
            image,
          },
          { id: "second", display: "portrait", image },
        ],
      },
    ]);
    const gallery = await getGallery("first-light");
    expect(gallery?.cover.focalPoint).toBe("0% 75%");
    expect(gallery?.photos).toMatchObject([
      {
        id: "first",
        display: "wide",
        alt: "First view",
        caption: "New light",
        focalLength: "50 mm",
        capturedAt: "2025-12-31",
      },
      { id: "second", display: "portrait", alt: image.alt, caption: image.caption },
    ]);
    expect(query).toHaveBeenCalledWith(expect.stringContaining("ORDER BY p._order"), [
      "first-light",
    ]);
  });
});
