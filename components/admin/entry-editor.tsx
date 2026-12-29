"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import type { EditableEntry, Kind, PhotoItem } from "@/lib/admin-entries";
import { RenderRichText } from "@/components/render-rich-text";
import { Dialog, MediaGrid, type MediaOption, Thumbnail, useMutation } from "./controls";

type EditorProps = { kind: Kind; entry?: EditableEntry; media: MediaOption[] };

function Sequence({
  photos,
  setPhotos,
  media,
  add,
}: {
  photos: PhotoItem[];
  setPhotos: (value: PhotoItem[]) => void;
  media: Map<number, MediaOption>;
  add: () => void;
}) {
  function move(index: number, offset: number) {
    const next = [...photos];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    setPhotos(next);
  }
  function change(index: number, patch: Partial<PhotoItem>) {
    setPhotos(photos.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }
  return (
    <section className="sequence stack">
      <h2>
        Photographs <em>({photos.length})</em>
      </h2>
      {photos.map((photo, i) => {
        const image = media.get(photo.image_id);
        return (
          <fieldset key={i}>
            <legend>Photograph {i + 1}</legend>
            <div className="photo-row">
              {image && <Thumbnail image={image} />}
              <div className="stack">
                <label>
                  Display
                  <select
                    value={photo.display}
                    onChange={(event) =>
                      change(i, { display: event.target.value as PhotoItem["display"] })
                    }
                  >
                    <option value="standard">Standard</option>
                    <option value="wide">Wide</option>
                    <option value="portrait">Portrait</option>
                  </select>
                </label>
                <label>
                  Alt override
                  <input
                    placeholder={image?.alt}
                    value={photo.alt_override ?? ""}
                    onChange={(event) => change(i, { alt_override: event.target.value })}
                  />
                </label>
                <label>
                  Caption override
                  <textarea
                    rows={2}
                    value={photo.caption_override ?? ""}
                    onChange={(event) =>
                      change(i, { caption_override: event.target.value })
                    }
                  />
                </label>
                <div className="tools">
                  <button type="button" disabled={i === 0} onClick={() => move(i, -1)}>
                    ↑ Up
                  </button>
                  <button
                    type="button"
                    disabled={i === photos.length - 1}
                    onClick={() => move(i, 1)}
                  >
                    ↓ Down
                  </button>
                  <button
                    type="button"
                    className="danger"
                    onClick={() => setPhotos(photos.filter((_, index) => index !== i))}
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          </fieldset>
        );
      })}
      <button type="button" onClick={add}>
        Add photograph
      </button>
    </section>
  );
}

export function EntryEditor({ kind, entry, media: initialMedia }: EditorProps) {
  const collection = kind === "collections";
  const [media, setMedia] = useState(initialMedia);
  const [mediaError, setMediaError] = useState("");
  const [markdown, setMarkdown] = useState(entry?.body ?? entry?.introduction ?? "");
  const [preview, setPreview] = useState(false);
  const [cover, setCover] = useState(entry?.cover_id ?? null);
  const [photos, setPhotos] = useState(entry?.photos ?? []);
  const [picker, setPicker] = useState<"cover" | "sequence" | null>(null);
  const images = new Map(media.map((image) => [image.id, image]));
  const coverImage = cover ? images.get(cover) : undefined;
  const { busy, error, save } = useMutation();
  const endpoint = `/api/admin/${kind}` + (entry ? `/${entry.id}` : "");
  const destination = `/admin/${kind}`;

  async function refreshMedia() {
    setMediaError("");
    try {
      const response = await fetch("/api/admin/media", { cache: "no-store" });
      if (!response.ok) throw new Error();
      setMedia(await response.json());
    } catch {
      setMediaError(
        "Could not refresh the media library. Check your session and try again.",
      );
    }
  }

  function choose(image: MediaOption) {
    if (picker === "cover") setCover(image.id);
    else
      setPhotos([
        ...photos,
        {
          image_id: image.id,
          display: "standard",
          caption_override: null,
          alt_override: null,
        },
      ]);
    setPicker(null);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const published = form.get("published_at");
    void save(endpoint, entry ? "PATCH" : "POST", destination, {
      ...Object.fromEntries(form),
      published_at: published ? new Date(`${published}Z`).toISOString() : null,
      featured: form.has("featured"),
      sample: form.has("sample"),
      cover_id: cover,
      ...(collection ? { introduction: markdown, photos } : { body: markdown }),
    });
  }

  return (
    <>
      <form className="editor" method="post" onSubmit={submit}>
        <div className="stack">
          <label>
            Title
            <input
              className="title-input"
              name="title"
              required
              defaultValue={entry?.title ?? ""}
            />
          </label>
          <label>
            Slug
            <input
              name="slug"
              defaultValue={entry?.slug ?? ""}
              placeholder="Leave blank to generate from title"
            />
          </label>
          <label>
            Description
            <textarea
              rows={3}
              name="description"
              defaultValue={entry?.description ?? ""}
            />
          </label>
          {collection && (
            <div className="pair">
              <label>
                Date range
                <input name="date_range" defaultValue={entry?.date_range ?? ""} />
              </label>
              <label>
                Location
                <input name="location" defaultValue={entry?.location ?? ""} />
              </label>
            </div>
          )}
          <div>
            <div className="bar">
              <label htmlFor="markdown">
                {collection ? "Introduction" : "Body"} · Markdown
              </label>
              <button
                type="button"
                aria-pressed={preview}
                onClick={() => setPreview(!preview)}
              >
                {preview ? "Hide preview" : "Show preview"}
              </button>
            </div>
            <textarea
              id="markdown"
              rows={collection ? 6 : 18}
              value={markdown}
              onChange={(event) => setMarkdown(event.target.value)}
            />
            {preview && (
              <section aria-label="Preview" className="prose preview">
                <RenderRichText data={markdown} />
              </section>
            )}
          </div>
          {collection && (
            <Sequence
              photos={photos}
              setPhotos={setPhotos}
              media={images}
              add={() => setPicker("sequence")}
            />
          )}
        </div>
        <aside className="stack">
          <label>
            Status
            <select name="_status" defaultValue={entry?._status || "draft"}>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
            </select>
          </label>
          <label>
            Publish at (UTC)
            <input
              type="datetime-local"
              step="any"
              name="published_at"
              defaultValue={entry?.published_at?.slice(0, -1)}
            />
            <small>Leave blank to use the time of publication.</small>
          </label>
          <div className="tools">
            <label>
              <input type="checkbox" name="featured" defaultChecked={entry?.featured} />{" "}
              Featured
            </label>
            <label>
              <input type="checkbox" name="sample" defaultChecked={entry?.sample} />{" "}
              Sample
            </label>
          </div>
          <label>
            Tags
            <input
              name="tags"
              placeholder="Separate with commas"
              defaultValue={entry?.tags.join(", ")}
            />
          </label>
          <div className="cover">
            <span>Cover {collection ? "(required)" : "(optional)"}</span>
            {coverImage && <Thumbnail image={coverImage} />}
            <div className="tools">
              <button type="button" onClick={() => setPicker("cover")}>
                {cover ? "Change cover" : "Choose cover"}
              </button>
              {cover && (
                <button type="button" className="bare" onClick={() => setCover(null)}>
                  Remove
                </button>
              )}
            </div>
          </div>
          {error && <p role="alert">{error}</p>}
          <button className="primary" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </button>
          {entry && (
            <button
              type="button"
              className="danger"
              disabled={busy}
              onClick={() => {
                if (confirm(`Permanently delete “${entry.title}”?`))
                  void save(endpoint, "DELETE", destination);
              }}
            >
              Delete {collection ? "collection" : "article"}
            </button>
          )}
        </aside>
      </form>
      {picker && (
        <Dialog
          title={picker === "cover" ? "Choose cover" : "Add photograph"}
          onDismiss={() => setPicker(null)}
        >
          {mediaError && <p role="alert">{mediaError}</p>}
          <MediaGrid
            media={media}
            choose={choose}
            action={
              <div className="tools">
                <Link target="_blank" rel="noopener" href="/admin/media">
                  Open library ↗
                </Link>
                <button type="button" onClick={refreshMedia}>
                  Refresh images
                </button>
              </div>
            }
          />
        </Dialog>
      )}
    </>
  );
}
