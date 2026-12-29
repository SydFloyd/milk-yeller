import { PhotoImage } from "@/components/photo-image";
import { PhotoMetadata } from "@/components/photo-metadata";
import type { Photo } from "@/lib/content";

export function GallerySequence({ photos }: { photos: Photo[] }) {
  return (
    <div className="gallery-sequence">
      {photos.map((photo, index) => (
        <figure
          className={`gallery-photo gallery-photo--${photo.display}`}
          key={photo.id}
        >
          <PhotoImage
            src={photo.src}
            focalPoint={photo.focalPoint}
            alt={photo.alt}
            width={photo.width}
            height={photo.height}
            priority={index === 0}
            sizes={
              photo.display === "portrait"
                ? "(max-width: 720px) 100vw, 58vw"
                : "(max-width: 720px) 100vw, 88vw"
            }
          />
          {(photo.caption ||
            photo.capturedAt ||
            photo.location ||
            photo.camera ||
            photo.lens) && (
            <figcaption>
              {photo.caption && <p>{photo.caption}</p>}
              <PhotoMetadata photo={photo} />
            </figcaption>
          )}
        </figure>
      ))}
    </div>
  );
}
