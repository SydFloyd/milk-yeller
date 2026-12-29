import { afterEach, describe, expect, it, vi } from "vitest";
import { prepareEntry, saveEntry } from "./admin-entries";
import { deleteMedia, editMedia, uploadMedia } from "./admin-media";
import { withRequestContext } from "./request-context";

const { query, transaction } = vi.hoisted(() => {
  const query = vi.fn();
  return {
    query,
    transaction: vi.fn(async (run: (client: unknown) => unknown) => run({ query })),
  };
});
vi.mock("./db", () => ({ query, withTransaction: transaction }));

const mediaBucket = { put: vi.fn(), delete: vi.fn(), get: vi.fn(), head: vi.fn() };
const bindings = { mediaBucket, env: { R2_PUBLIC_URL: "https://media.example.org/" } };
afterEach(() => {
  query.mockReset();
  vi.clearAllMocks();
});

describe("editor", () => {
  it("normalizes slugs, tags and Markdown without accepting arbitrary column names", () => {
    const { fields, tags } = prepareEntry("articles", {
      title: "  Café, at noon! ",
      slug: " ",
      body: " **Quiet** ",
      tags: "place, light, , ",
      updated_at: "yesterday",
      _status: "draft",
    });
    expect(fields).toMatchObject({
      title: "Café, at noon!",
      slug: "cafe-at-noon",
      body: { format: "markdown", markdown: "**Quiet**" },
    });
    expect(fields).not.toHaveProperty("updated_at");
    expect(tags).toEqual(["place", "light"]);
  });
  it("rejects invalid records before publication", () => {
    expect(() => prepareEntry("collections", { title: "Fog" })).toThrow(/cover/);
    expect(() =>
      prepareEntry("collections", {
        title: "Fog",
        cover_id: 3,
        photos: [{ image_id: 1, display: "small" }],
      }),
    ).toThrow(/photos/);
    expect(() =>
      prepareEntry("articles", {
        title: "Fog",
        description: "A view",
        _status: "published",
      }),
    ).toThrow(/article/);
  });
  it("saves the parent, tags and sequence in one transaction in editorial order", async () => {
    query.mockResolvedValueOnce({ rows: [{ id: 25 }] }).mockResolvedValue({ rows: [] });
    await saveEntry("collections", {
      title: "Dusk",
      cover_id: 3,
      tags: "a,b",
      photos: [
        { image_id: 7, display: "portrait", alt_override: "Lake" },
        { image_id: 3, display: "wide" },
      ],
    });
    expect(transaction).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0][0]).toMatch(/INSERT INTO photo_collections /);
    const tags = query.mock.calls[2];
    expect(tags[0]).toContain("INSERT INTO photo_collections_tags");
    expect(JSON.parse(tags[1][1])).toMatchObject([{ value: "a" }, { value: "b" }]);
    const photos = query.mock.calls[4];
    expect(photos[0]).toContain("WITH ORDINALITY");
    expect(photos[1][0]).toBe(25);
    expect(JSON.parse(photos[1][1])).toMatchObject([
      { image_id: 7, display: "portrait", alt_override: "Lake" },
      { image_id: 3, display: "wide" },
    ]);
  });
});

function upload(file: Blob) {
  const form = new FormData();
  form.append("file", file, "My photo.png");
  form.set("width", "50");
  form.set("height", "80");
  form.set("alt", "A red sky");
  const request = new Request("https://example.org/api/admin/media", {
    method: "POST",
    body: form,
  });
  return withRequestContext(bindings, async () =>
    Response.json(await uploadMedia(request)),
  );
}

describe("media library", () => {
  const png = new Blob([Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10)], {
    type: "image/png",
  });
  it("uploads immutable objects and stores metadata under a unique media key", async () => {
    query.mockResolvedValueOnce([{ id: 9 }]);
    await upload(png);
    const [key, data, options] = mediaBucket.put.mock.calls[0];
    expect(key).toMatch(/^media\/my-photo-[\da-f-]+\.png$/);
    expect(data.byteLength).toBe(png.size);
    expect(options.httpMetadata).toEqual({
      contentType: "image/png",
      cacheControl: "public, max-age=31536000, immutable",
    });
    expect(query.mock.calls[0][1]).toEqual(
      expect.arrayContaining([
        "A red sky",
        50,
        80,
        "image/png",
        png.size,
        "https://media.example.org/" + key,
      ]),
    );
  });
  it("removes an orphaned upload on insert failure and rejects spoofed images", async () => {
    await expect(upload(new Blob(["text"], { type: "image/png" }))).rejects.toMatchObject(
      { status: 415 },
    );
    expect(mediaBucket.put).not.toHaveBeenCalled();
    query.mockRejectedValueOnce(Error("database error"));
    await expect(upload(png)).rejects.toThrow("database error");
    expect(mediaBucket.delete).toHaveBeenCalledWith(mediaBucket.put.mock.calls[0][0]);
  });
  it("updates only supplied metadata and keeps the R2 key fixed", async () => {
    query.mockResolvedValueOnce([{ id: 9 }]);
    await editMedia(9, { caption: "New", filename: "another.jpg" });
    expect(query.mock.calls[0][0]).toContain("SET caption = $2, updated_at");
    expect(query.mock.calls[0][1]).toEqual([9, "New"]);
  });
  it.each([true, false])(
    "checks references before deleting an image (used = %s)",
    async (used) => {
      query
        .mockResolvedValueOnce({ rows: [{ prefix: "media", filename: "test.jpg" }] })
        .mockResolvedValueOnce({ rows: [{ used }] });
      const operation = withRequestContext(bindings, async () => {
        await deleteMedia(3);
        return new Response(null);
      });
      if (used) {
        await expect(operation).rejects.toMatchObject({ status: 409 });
        expect(query).toHaveBeenCalledTimes(2);
        expect(mediaBucket.delete).not.toHaveBeenCalled();
      } else {
        await operation;
        expect(query.mock.calls[2][0]).toMatch(/DELETE FROM media/);
        expect(mediaBucket.delete).toHaveBeenCalledWith("media/test.jpg");
      }
      expect(query.mock.calls[0][0]).toContain("FOR UPDATE");
      expect(query.mock.calls[1][0]).toContain("articles WHERE cover_id");
      expect(query.mock.calls[1][0]).toContain("photo_collections WHERE cover_id");
      expect(query.mock.calls[1][0]).toContain("photo_collections_photos WHERE image_id");
    },
  );
});
