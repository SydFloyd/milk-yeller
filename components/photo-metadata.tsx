import { formatDate } from "@/lib/format";
import type { Photo } from "@/lib/content";

export function PhotoMetadata({ photo }: { photo: Photo }) {
  const entries = [
    photo.capturedAt
      ? { label: "Made", value: formatDate(photo.capturedAt, true) }
      : undefined,
    photo.location ? { label: "Place", value: photo.location } : undefined,
    photo.camera ? { label: "Camera", value: photo.camera } : undefined,
    photo.lens ? { label: "Lens", value: photo.lens } : undefined,
    photo.focalLength ? { label: "Focal length", value: photo.focalLength } : undefined,
    photo.aperture ? { label: "Aperture", value: photo.aperture } : undefined,
    photo.shutterSpeed ? { label: "Shutter", value: photo.shutterSpeed } : undefined,
    photo.iso ? { label: "ISO", value: String(photo.iso) } : undefined,
  ].filter((entry): entry is { label: string; value: string } => Boolean(entry));

  if (entries.length === 0) {
    return null;
  }

  return (
    <dl className="photo-metadata">
      {entries.map((entry) => (
        <div key={entry.label}>
          <dt>{entry.label}</dt>
          <dd>{entry.value}</dd>
        </div>
      ))}
    </dl>
  );
}
