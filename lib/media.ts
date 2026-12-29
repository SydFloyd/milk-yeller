import { setting } from "./request-context";

export type MediaRow = {
  id: number;
  alt: string;
  caption: string | null;
  captured_at: string | null;
  location: string | null;
  camera: string | null;
  lens: string | null;
  focal_length: string | null;
  aperture: string | null;
  shutter_speed: string | null;
  iso: string | null;
  url: string | null;
  prefix: string | null;
  filename: string | null;
  legacy_path: string | null;
  width: number | null;
  height: number | null;
  focal_x: number | null;
  focal_y: number | null;
};

export function mediaUrl(source: string) {
  if (/^https?:\/\//.test(source) || source.startsWith("/media/")) return source;
  const cleanSource = source.replace(/^\/+/, "");
  const mediaBase = setting("NEXT_PUBLIC_MEDIA_BASE_URL")?.replace(/\/+$/, "");
  return mediaBase ? `${mediaBase}/${cleanSource}` : `/media/${cleanSource}`;
}

export function mediaSource(row: MediaRow) {
  // Older rows can contain a URL for Payload's now retired file endpoint.
  if (row.url && !/\/api\/media\/file\//.test(row.url)) return mediaUrl(row.url);
  const base = setting("R2_PUBLIC_URL") || setting("NEXT_PUBLIC_MEDIA_BASE_URL");
  if (row.filename && base) {
    const path = [row.prefix, row.filename]
      .filter((part): part is string => Boolean(part))
      .map(encodeURIComponent)
      .join("/");
    return `${base.replace(/\/+$/, "")}/${path}`;
  }
  return mediaUrl(row.legacy_path || row.filename || "");
}
