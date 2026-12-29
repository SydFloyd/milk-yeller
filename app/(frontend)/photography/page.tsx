import type { Metadata } from "next";
import Link from "next/link";
import { EntryLabel } from "@/components/entry-label";
import { PhotoImage } from "@/components/photo-image";
import { formatDate } from "@/lib/format";
import { getGalleries } from "@/lib/content";

export const metadata: Metadata = {
  title: "Photography",
  description: "Photography collections about weather, distance, travel, and home.",
  alternates: { canonical: "/photography" },
};

export const dynamic = "force-dynamic";

export default async function PhotographyPage() {
  const galleries = await getGalleries();

  return (
    <>
      <header className="page-intro">
        <EntryLabel kind="Collection" />
        <h1>Photography</h1>
        <p>
          Sequenced studies of weather, distance, rooms, and the ways a place changes when
          revisited.
        </p>
      </header>

      <div className="gallery-index gallery-index--all">
        {galleries.map((gallery, index) => (
          <article className="gallery-tease" key={gallery.slug}>
            <Link
              className="gallery-tease__image image-link"
              href={`/photography/${gallery.slug}`}
            >
              <PhotoImage
                src={gallery.cover.src}
                focalPoint={gallery.cover.focalPoint}
                alt={gallery.cover.alt}
                width={gallery.cover.width}
                height={gallery.cover.height}
                priority={index === 0}
                sizes={
                  index % 3 === 0
                    ? "(max-width: 800px) 100vw, 60vw"
                    : "(max-width: 800px) 100vw, 37vw"
                }
              />
            </Link>
            <div className="gallery-tease__copy">
              <div>
                <h2>
                  <Link href={`/photography/${gallery.slug}`}>{gallery.title}</Link>
                </h2>
                <p>{gallery.description}</p>
              </div>
              <p className="gallery-tease__date">
                {gallery.dateRange ?? formatDate(gallery.published, true)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
