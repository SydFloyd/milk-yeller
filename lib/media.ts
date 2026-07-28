export function mediaUrl(source: string) {
  if (/^https?:\/\//.test(source)) {
    return source;
  }

  const cleanSource = source.replace(/^\/+/, "");
  const mediaBase = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/+$/, "");

  return mediaBase ? `${mediaBase}/${cleanSource}` : `/media/${cleanSource}`;
}
