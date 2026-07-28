import type { ImageLoaderProps } from "next/image";

export default function cloudflareImageLoader({ src, width, quality }: ImageLoaderProps) {
  const transformBase = process.env.NEXT_PUBLIC_IMAGE_TRANSFORM_URL?.replace(/\/+$/, "");

  if (!transformBase || !/^https?:\/\//.test(src)) {
    return src;
  }

  const options = [
    `width=${width}`,
    `quality=${quality ?? 85}`,
    "format=auto",
    "fit=scale-down",
    "metadata=none",
  ].join(",");

  return `${transformBase}/${options}/${src}`;
}
