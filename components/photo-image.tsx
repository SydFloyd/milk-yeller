import Image from "next/image";
import { mediaUrl } from "@/lib/media";

type PhotoImageProps = {
  src: string;
  alt: string;
  width: number;
  height: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
};

export function PhotoImage({
  src,
  alt,
  width,
  height,
  sizes = "(max-width: 720px) 100vw, 85vw",
  priority = false,
  className,
}: PhotoImageProps) {
  return (
    <Image
      className={className}
      src={mediaUrl(src)}
      alt={alt}
      width={width}
      height={height}
      sizes={sizes}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      quality={90}
    />
  );
}
