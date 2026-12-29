"use client";

import { useState, type FormEvent } from "react";
import type { MediaRow } from "@/lib/media";
import { Dialog, MediaGrid, Thumbnail, useMutation } from "./controls";

const cameraFields = {
  camera: "Camera",
  lens: "Lens",
  focal_length: "Focal length",
  aperture: "Aperture",
  shutter_speed: "Shutter speed",
  iso: "ISO",
} as const;

async function dimensions(file: File) {
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return { width: image.naturalWidth, height: image.naturalHeight };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function MediaEditor({ image }: { image: MediaRow | null }) {
  const { busy, error, save } = useMutation();
  const [checking, setChecking] = useState(false);
  const [fileError, setFileError] = useState("");
  const endpoint = "/api/admin/media" + (image ? `/${image.id}` : "");
  const destination = "/admin/media";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (image) {
      // Keep the original timestamp when only the other metadata changed.
      if (data.get("captured_at") === image.captured_at?.slice(0, 10)) {
        data.delete("captured_at");
      }
      await save(endpoint, "PATCH", destination, Object.fromEntries(data));
      return;
    }
    const file = data.get("file");
    if (!(file instanceof File) || !file.size) return setFileError("Choose an image.");
    if (file.size > 25 * 1024 * 1024)
      return setFileError("Images must be at most 25 MiB.");
    setFileError("");
    setChecking(true);
    try {
      const { width, height } = await dimensions(file);
      data.set("width", String(width));
      data.set("height", String(height));
      await save(endpoint, "POST", destination, data);
    } catch {
      setFileError("The browser could not open this image.");
    } finally {
      setChecking(false);
    }
  }
  return (
    <form method="post" onSubmit={submit} className="stack">
      {image ? (
        <div className="media-detail">
          <Thumbnail image={image} />
          <small>
            {image.filename} · {image.width} × {image.height}
          </small>
        </div>
      ) : (
        <label>
          Image · JPEG, PNG, WebP or AVIF up to 25 MiB
          <input
            type="file"
            name="file"
            required
            accept="image/jpeg,image/png,image/webp,image/avif"
          />
        </label>
      )}
      <label>
        Alt text
        <input name="alt" required defaultValue={image?.alt} />
      </label>
      <label>
        Caption
        <textarea name="caption" rows={2} defaultValue={image?.caption ?? ""} />
      </label>
      <div className="pair">
        <label>
          Captured on
          <input
            type="date"
            name="captured_at"
            defaultValue={image?.captured_at?.slice(0, 10)}
          />
        </label>
        <label>
          Location
          <input name="location" defaultValue={image?.location ?? ""} />
        </label>
      </div>
      <details>
        <summary>Camera metadata</summary>
        <div className="pair">
          {(Object.keys(cameraFields) as (keyof typeof cameraFields)[]).map((key) => (
            <label key={key}>
              {cameraFields[key]}
              <input name={key} defaultValue={image?.[key] ?? ""} />
            </label>
          ))}
        </div>
      </details>
      {(fileError || error) && <p role="alert">{fileError || error}</p>}
      <div className="bar">
        <button className="primary" disabled={busy || checking}>
          {busy || checking ? "Saving…" : image ? "Save changes" : "Upload image"}
        </button>
        {image && (
          <button
            type="button"
            className="danger"
            disabled={busy}
            onClick={() => {
              if (confirm("Permanently delete this image from the library and storage?"))
                void save(endpoint, "DELETE", destination);
            }}
          >
            Delete image
          </button>
        )}
      </div>
    </form>
  );
}

export function MediaLibrary({ media }: { media: MediaRow[] }) {
  const [selection, setSelection] = useState<MediaRow | null | "upload">(null);
  return (
    <>
      <MediaGrid
        media={media}
        choose={setSelection}
        action={
          <button className="primary" onClick={() => setSelection("upload")}>
            Upload image
          </button>
        }
      />
      {selection && (
        <Dialog
          title={selection === "upload" ? "Upload image" : "Edit image"}
          onDismiss={() => setSelection(null)}
        >
          <MediaEditor image={selection === "upload" ? null : selection} />
        </Dialog>
      )}
    </>
  );
}
