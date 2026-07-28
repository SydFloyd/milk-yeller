import type { ComponentPropsWithoutRef } from "react";
import { mediaUrl } from "@/lib/media";

function MdxLink({ href = "", children, ...props }: ComponentPropsWithoutRef<"a">) {
  const external = /^https?:\/\//.test(href);

  return (
    <a
      href={href}
      {...props}
      {...(external ? { rel: "noreferrer", target: "_blank" } : {})}
    >
      {children}
    </a>
  );
}

function Figure({
  src,
  alt,
  caption,
  width,
  height,
}: {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
}) {
  const imageWidth = Number(width);
  const imageHeight = Number(height);

  return (
    <figure className="prose-figure">
      {/* MDX figures are already optimized web assets and keep their authored dimensions. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={mediaUrl(src)}
        alt={alt}
        width={imageWidth}
        height={imageHeight}
        loading="lazy"
        decoding="async"
      />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

export const mdxComponents = {
  a: MdxLink,
  Figure,
};
