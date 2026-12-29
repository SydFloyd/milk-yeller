import type { ImageData } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

type PhotoImageProps = ImageData & {
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function PhotoImage({
  src,
  alt,
  width,
  height,
  priority = false,
  className,
  focalPoint,
}: PhotoImageProps) {
  return (
    // R2 serves the authored image directly.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={className}
      src={mediaUrl(src)}
      alt={alt}
      width={width}
      height={height}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      style={focalPoint ? { objectPosition: focalPoint } : undefined}
    />
  );
}
