import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { EntryLabel } from "@/components/entry-label";
import { GallerySequence } from "@/components/gallery-sequence";
import { RenderRichText } from "@/components/render-rich-text";
import { formatDate } from "@/lib/format";
import { getGallery } from "@/lib/content";
import { mediaUrl } from "@/lib/media";

type GalleryPageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: GalleryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const gallery = await getGallery(slug);

  if (!gallery) {
    return {};
  }

  return {
    title: gallery.title,
    description: gallery.description,
    alternates: { canonical: `/photography/${gallery.slug}` },
    openGraph: {
      type: "article",
      title: gallery.title,
      description: gallery.description,
      publishedTime: gallery.published,
      images: [
        {
          url: mediaUrl(gallery.cover.src),
          width: gallery.cover.width,
          height: gallery.cover.height,
          alt: gallery.cover.alt,
        },
      ],
    },
  };
}

export default async function GalleryPage({ params }: GalleryPageProps) {
  const { slug } = await params;
  const gallery = await getGallery(slug);

  if (!gallery) {
    notFound();
  }

  return (
    <article className="collection-page">
      <header className="entry-header entry-header--collection">
        <Link className="back-link" href="/photography">
          <span aria-hidden="true">←</span> Photography
        </Link>
        <EntryLabel kind="Collection" sample={gallery.sample} />
        <h1>{gallery.title}</h1>
        <p className="entry-dek">{gallery.description}</p>
        <div className="entry-facts">
          <p>
            <time dateTime={gallery.published}>{formatDate(gallery.published)}</time>
          </p>
          {gallery.dateRange && <p>{gallery.dateRange}</p>}
          {gallery.location && <p>{gallery.location}</p>}
          <p>
            {gallery.photos.length}{" "}
            {gallery.photos.length === 1 ? "photograph" : "photographs"}
          </p>
        </div>
      </header>

      {gallery.introduction && (
        <div className="prose collection-introduction">
          <RenderRichText data={gallery.introduction} />
        </div>
      )}

      <GallerySequence photos={gallery.photos} />
    </article>
  );
}
