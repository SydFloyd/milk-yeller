import { describe, expect, it } from "vitest";
import { getArticles, getGalleries } from "./legacy-content";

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
