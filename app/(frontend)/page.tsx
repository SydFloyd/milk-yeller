import Link from "next/link";
import { ArrowLink } from "@/components/arrow-link";
import { EntryLabel } from "@/components/entry-label";
import { PhotoImage } from "@/components/photo-image";
import { formatDate, readingTime } from "@/lib/format";
import { getArticles, getGalleries } from "@/lib/content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [galleries, articles] = await Promise.all([getGalleries(), getArticles()]);
  const featuredGallery = galleries.find((gallery) => gallery.featured) ?? galleries[0];

  return (
    <>
      <section className="home-intro" aria-labelledby="home-title">
        <p className="eyebrow">Photography &amp; writing</p>
        <h1 id="home-title">
          Notes on <em>place, attention,</em> and the ordinary.
        </h1>
        <p className="home-intro__dek">
          A slowly kept record of weather, distance, rooms, and roads.
        </p>
      </section>

      {featuredGallery && (
        <section className="featured-work" aria-labelledby="featured-title">
          <Link
            className="featured-work__image image-link"
            href={`/photography/${featuredGallery.slug}`}
            aria-label={`View ${featuredGallery.title}`}
          >
            <PhotoImage
              src={featuredGallery.cover.src}
              focalPoint={featuredGallery.cover.focalPoint}
              alt={featuredGallery.cover.alt}
              width={featuredGallery.cover.width}
              height={featuredGallery.cover.height}
              sizes="(max-width: 720px) 100vw, 92vw"
              priority
            />
          </Link>
          <div className="featured-work__caption">
            <div>
              <EntryLabel kind="Collection" sample={featuredGallery.sample} />
              <h2 id="featured-title">{featuredGallery.title}</h2>
              <p>{featuredGallery.description}</p>
            </div>
            <ArrowLink href={`/photography/${featuredGallery.slug}`}>
              View collection
            </ArrowLink>
          </div>
        </section>
      )}

      <section className="home-section" aria-labelledby="selected-photography">
        <header className="section-heading">
          <h2 id="selected-photography">Selected photography</h2>
          <ArrowLink href="/photography">All collections</ArrowLink>
        </header>
        <div className="gallery-index gallery-index--home">
          {galleries.slice(0, 3).map((gallery, index) => (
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
                  sizes={
                    index === 0
                      ? "(max-width: 800px) 100vw, 55vw"
                      : "(max-width: 800px) 100vw, 34vw"
                  }
                />
              </Link>
              <div className="gallery-tease__copy">
                <h3>
                  <Link href={`/photography/${gallery.slug}`}>{gallery.title}</Link>
                </h3>
                <p>{gallery.dateRange ?? formatDate(gallery.published, true)}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="home-section writing-section" aria-labelledby="recent-writing">
        <header className="section-heading">
          <h2 id="recent-writing">Recent writing</h2>
          <ArrowLink href="/writing">All writing</ArrowLink>
        </header>
        <div className="writing-list">
          {articles.slice(0, 3).map((article) => (
            <article className="writing-row" key={article.slug}>
              <p className="writing-row__date">
                <time dateTime={article.published}>
                  {formatDate(article.published, true)}
                </time>
              </p>
              <div className="writing-row__copy">
                <h3>
                  <Link href={`/writing/${article.slug}`}>{article.title}</Link>
                </h3>
                <p>{article.description}</p>
              </div>
              <p className="writing-row__meta">
                {readingTime(article.bodyText)} min read
              </p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
